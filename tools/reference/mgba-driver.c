#include <mgba/core/core.h>
#include <mgba/core/log.h>
#include <mgba/core/serialize.h>
#include <mgba/core/version.h>
#include <mgba/internal/arm/arm.h>
#include <mgba-util/vfs.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Research driver only. The emulator executes the user's local ROM. */
static void quiet_log(struct mLogger *logger, int category, enum mLogLevel level,
                      const char *format, va_list args) {
    (void) logger; (void) category; (void) level; (void) format; (void) args;
}

static int ram_range(unsigned address, unsigned count) {
    return count <= 0x40000 &&
        ((address >= 0x02000000 && address <= 0x02040000 - count) ||
         (address >= 0x03000000 && address <= 0x03008000 - count));
}

int main(int argc, char **argv) {
    if (argc != 2) { fprintf(stderr, "usage: mgba-driver ROM.gba\n"); return 2; }
    struct mLogger logger = { .log = quiet_log };
    mLogSetDefaultLogger(&logger);
    struct mCore *core = mCoreFind(argv[1]);
    if (!core || !core->init(core)) return 3;
    mCoreInitConfig(core, "fe7-reference");
    mCoreConfigSetDefaultValue(&core->config, "idleOptimization", "detect");
    mCoreConfigSetDefaultIntValue(&core->config, "audioSync", 0);
    mCoreConfigSetDefaultIntValue(&core->config, "videoSync", 0);
    mCoreLoadConfig(core);
    color_t pixels[240 * 160] = {0};
    core->setVideoBuffer(core, pixels, 240);
    if (!mCoreLoadFile(core, argv[1])) return 4;
    core->reset(core);
    setvbuf(stdout, NULL, _IOLBF, 0);
    char title[17] = {0}, code[17] = {0};
    core->getGameTitle(core, title);
    core->getGameCode(core, code);
    printf("{\"ready\":true,\"version\":\"%s\",\"title\":\"%s\",\"code\":\"%s\"}\n",
           projectVersion, title, code);

    char line[4096], command[32], path[4000];
    unsigned first, second, arguments[4];
    while (fgets(line, sizeof(line), stdin)) {
        if (sscanf(line, "%31s", command) != 1) continue;
        if (!strcmp(command, "quit")) break;
        if (!strcmp(command, "frames") && sscanf(line, "%*s %u %u", &first, &second) == 2 && first <= 36000 && second <= 1023) {
            core->setKeys(core, second);
            for (unsigned i = 0; i < first; i++) core->runFrame(core);
            core->setKeys(core, 0);
            printf("{\"ok\":true,\"frame\":%u}\n", core->frameCounter(core));
        } else if (!strcmp(command, "read") && sscanf(line, "%*s %x %u", &first, &second) == 2 && second <= 1024) {
            printf("{\"address\":%u,\"bytes\":[", first);
            for (unsigned i = 0; i < second; i++) printf("%s%u", i ? "," : "", core->busRead8(core, first + i));
            puts("]}");
        } else if (!strcmp(command, "write8") && sscanf(line, "%*s %x %u", &first, &second) == 2 && ram_range(first, 1) && second <= 255) {
            core->busWrite8(core, first, second);
            puts("{\"ok\":true,\"instrumented\":true}");
        } else if (!strcmp(command, "call") && sscanf(line, "%*s %x %x %x %x %x", &first,
                   &arguments[0], &arguments[1], &arguments[2], &arguments[3]) == 5 &&
                   first >= 0x08000000 && first < 0x09000000 && !(first & 1)) {
            /* Isolated function probe. Reload/reset before resuming normal play. */
            struct ARMCore *cpu = core->cpu;
            int32_t status = 0xff, stack = 0x03007e00, link = 0x0203fff1;
            core->busWrite16(core, 0x0203fff0, 0xe7fe);
            core->writeRegister(core, "cpsr", &status);
            core->writeRegister(core, "sp", &stack);
            core->writeRegister(core, "lr", &link);
            for (unsigned i = 0; i < 4; i++) cpu->gprs[i] = arguments[i];
            core->writeRegister(core, "pc", &first);
            unsigned steps = 0;
            while ((unsigned) cpu->gprs[ARM_PC] != 0x0203fff2 && steps < 1000000) {
                core->step(core);
                steps++;
            }
            printf("{\"ok\":%s,\"instrumented\":true,\"r0\":%u,\"steps\":%u,\"pc\":%u}\n",
                   steps < 1000000 ? "true" : "false", (unsigned) cpu->gprs[0], steps,
                   (unsigned) cpu->gprs[ARM_PC]);
        } else if (!strcmp(command, "export-save") && sscanf(line, "%*s %3999s", path) == 1) {
            void *data = NULL;
            size_t size = core->savedataClone(core, &data);
            FILE *file = size ? fopen(path, "wb") : NULL;
            int ok = file && fwrite(data, 1, size, file) == size;
            if (file && fclose(file)) ok = 0;
            free(data);
            printf("{\"ok\":%s,\"size\":%zu}\n", ok ? "true" : "false", size);
        } else if (!strcmp(command, "import-save") && sscanf(line, "%*s %3999s", path) == 1) {
            int ok = mCoreLoadSaveFile(core, path, true);
            if (ok) core->reset(core);
            printf("{\"ok\":%s,\"instrumented\":true}\n", ok ? "true" : "false");
        } else if ((!strcmp(command, "save") || !strcmp(command, "load")) && sscanf(line, "%*s %3999s", path) == 1) {
            int saving = !strcmp(command, "save");
            struct VFile *file = VFileOpen(path, saving ? O_CREAT | O_TRUNC | O_RDWR : O_RDONLY);
            int ok = file && (saving ? mCoreSaveStateNamed(core, file, SAVESTATE_SAVEDATA | SAVESTATE_RTC) :
                                      mCoreLoadStateNamed(core, file, SAVESTATE_SAVEDATA | SAVESTATE_RTC));
            if (file) file->close(file);
            printf("{\"ok\":%s,\"frame\":%u}\n", ok ? "true" : "false", core->frameCounter(core));
        } else if (!strcmp(command, "capture") && sscanf(line, "%*s %3999s", path) == 1) {
            FILE *file = fopen(path, "wb");
            if (!file) { puts("{\"ok\":false}"); continue; }
            for (unsigned i = 0; i < 240 * 160; i++) {
                unsigned char rgba[4] = {pixels[i] & 255, (pixels[i] >> 8) & 255, (pixels[i] >> 16) & 255, 255};
                fwrite(rgba, 1, 4, file);
            }
            int ok = fclose(file) == 0;
            printf("{\"ok\":%s,\"width\":240,\"height\":160,\"frame\":%u}\n", ok ? "true" : "false", core->frameCounter(core));
        } else if (!strcmp(command, "reset")) {
            core->reset(core);
            puts("{\"ok\":true}");
        } else {
            puts("{\"ok\":false,\"error\":\"invalid command\"}");
        }
    }
    mCoreConfigDeinit(&core->config);
    core->deinit(core);
    return 0;
}
