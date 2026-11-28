import {
  COMPANY_TRIALS_SAVE_KEY,
  createCompanyTrialsCampaign, createCompanyTrialsController, loadCompanyTrialsCampaign,
  nextCompanyTrialsEncounter, retryCompanyTrialsEncounter, saveCompanyTrialsCampaign,
  startCompanyTrialsEncounter, updateCompanyTrialsBattle, type CompanyTrialsCampaign
} from "./companyTrialsCampaign";
import type { TacticsCampaignService } from "./originalHost";

export const companyTrialsService: TacticsCampaignService<CompanyTrialsCampaign> = {
  saveKey: COMPANY_TRIALS_SAVE_KEY, progression: true, label: "Company Trials progression", create: createCompanyTrialsCampaign,
  controller: createCompanyTrialsController, load: loadCompanyTrialsCampaign, save: saveCompanyTrialsCampaign,
  update: updateCompanyTrialsBattle, start: startCompanyTrialsEncounter,
  next: nextCompanyTrialsEncounter, retry: retryCompanyTrialsEncounter
};

