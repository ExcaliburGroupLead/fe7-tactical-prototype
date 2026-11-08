import {
  createCompanyTrialsCampaign, createCompanyTrialsController, loadCompanyTrialsCampaign,
  nextCompanyTrialsEncounter, retryCompanyTrialsEncounter, saveCompanyTrialsCampaign,
  startCompanyTrialsEncounter, updateCompanyTrialsBattle, type CompanyTrialsCampaign
} from "./companyTrialsCampaign";
import type { TacticsCampaignService } from "./originalHost";

export const companyTrialsService: TacticsCampaignService<CompanyTrialsCampaign> = {
  progression: true, label: "Company Trials progression", create: createCompanyTrialsCampaign,
  controller: createCompanyTrialsController, load: loadCompanyTrialsCampaign, save: saveCompanyTrialsCampaign,
  update: updateCompanyTrialsBattle, start: startCompanyTrialsEncounter,
  next: nextCompanyTrialsEncounter, retry: retryCompanyTrialsEncounter
};
