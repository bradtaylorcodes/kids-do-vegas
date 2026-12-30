import * as migration_20261126_025651_initial from './20261126_025651_initial';
import * as migration_20261128_231617_editor_role_single_account from './20261128_231617_editor_role_single_account';
import * as migration_20261205_232247_areas_categories_localization from './20261205_232247_areas_categories_localization';
import * as migration_20261207_011958_organizations_locations from './20261207_011958_organizations_locations';
import * as migration_20261207_030601_resources from './20261207_030601_resources';
import * as migration_20261212_012129_events from './20261212_012129_events';
import * as migration_20261212_021205_heartbeat_job from './20261212_021205_heartbeat_job';
import * as migration_20261213_004748_problem_reports from './20261213_004748_problem_reports';
import * as migration_20261213_010426_listing_last_verified_translation_status from './20261213_010426_listing_last_verified_translation_status';
import * as migration_20261220_011009_translation_cache from './20261220_011009_translation_cache';
import * as migration_20261221_053127_unified_listings from './20261221_053127_unified_listings';
import * as migration_20261223_010016_category_description from './20261223_010016_category_description';
import * as migration_20261228_075322_researched_listings from './20261228_075322_researched_listings';
import * as migration_20261230_224706_editor_decided_evidence from './20261230_224706_editor_decided_evidence';

export const migrations = [
  {
    up: migration_20261126_025651_initial.up,
    down: migration_20261126_025651_initial.down,
    name: '20261126_025651_initial',
  },
  {
    up: migration_20261128_231617_editor_role_single_account.up,
    down: migration_20261128_231617_editor_role_single_account.down,
    name: '20261128_231617_editor_role_single_account',
  },
  {
    up: migration_20261205_232247_areas_categories_localization.up,
    down: migration_20261205_232247_areas_categories_localization.down,
    name: '20261205_232247_areas_categories_localization',
  },
  {
    up: migration_20261207_011958_organizations_locations.up,
    down: migration_20261207_011958_organizations_locations.down,
    name: '20261207_011958_organizations_locations',
  },
  {
    up: migration_20261207_030601_resources.up,
    down: migration_20261207_030601_resources.down,
    name: '20261207_030601_resources',
  },
  {
    up: migration_20261212_012129_events.up,
    down: migration_20261212_012129_events.down,
    name: '20261212_012129_events',
  },
  {
    up: migration_20261212_021205_heartbeat_job.up,
    down: migration_20261212_021205_heartbeat_job.down,
    name: '20261212_021205_heartbeat_job',
  },
  {
    up: migration_20261213_004748_problem_reports.up,
    down: migration_20261213_004748_problem_reports.down,
    name: '20261213_004748_problem_reports',
  },
  {
    up: migration_20261213_010426_listing_last_verified_translation_status.up,
    down: migration_20261213_010426_listing_last_verified_translation_status.down,
    name: '20261213_010426_listing_last_verified_translation_status',
  },
  {
    up: migration_20261220_011009_translation_cache.up,
    down: migration_20261220_011009_translation_cache.down,
    name: '20261220_011009_translation_cache',
  },
  {
    up: migration_20261221_053127_unified_listings.up,
    down: migration_20261221_053127_unified_listings.down,
    name: '20261221_053127_unified_listings',
  },
  {
    up: migration_20261223_010016_category_description.up,
    down: migration_20261223_010016_category_description.down,
    name: '20261223_010016_category_description',
  },
  {
    up: migration_20261228_075322_researched_listings.up,
    down: migration_20261228_075322_researched_listings.down,
    name: '20261228_075322_researched_listings',
  },
  {
    up: migration_20261230_224706_editor_decided_evidence.up,
    down: migration_20261230_224706_editor_decided_evidence.down,
    name: '20261230_224706_editor_decided_evidence'
  },
];
