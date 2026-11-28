import * as migration_20261126_025651_initial from './20261126_025651_initial';
import * as migration_20261128_231617_editor_role_single_account from './20261128_231617_editor_role_single_account';

export const migrations = [
  {
    up: migration_20261126_025651_initial.up,
    down: migration_20261126_025651_initial.down,
    name: '20261126_025651_initial',
  },
  {
    up: migration_20261128_231617_editor_role_single_account.up,
    down: migration_20261128_231617_editor_role_single_account.down,
    name: '20261128_231617_editor_role_single_account'
  },
];
