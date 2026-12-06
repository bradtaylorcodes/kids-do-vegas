import * as migration_20261126_025651_initial from './20261126_025651_initial';
import * as migration_20261128_231617_editor_role_single_account from './20261128_231617_editor_role_single_account';
import * as migration_20261205_232247_areas_categories_localization from './20261205_232247_areas_categories_localization';
import * as migration_20261206_050518_slug_format from './20261206_050518_slug_format';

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
    up: migration_20261206_050518_slug_format.up,
    down: migration_20261206_050518_slug_format.down,
    name: '20261206_050518_slug_format'
  },
];
