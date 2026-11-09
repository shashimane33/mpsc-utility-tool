import { CampaignId } from '@/components/AdSpace';

export interface ActiveSponsorConfig {
  hasActiveSponsor: boolean;
  campaignId: CampaignId; // Points to the sponsor entry in AD_INVENTORY
}

// 🟢 TOGGLE THIS WHEN YOU GET A SPONSOR:
export const ACTIVE_SPONSOR: ActiveSponsorConfig = {
  hasActiveSponsor: false, // Set to 'true' when Physics Wallah / Vision IAS pays you!
  campaignId: 'coaching-sponsor',
};