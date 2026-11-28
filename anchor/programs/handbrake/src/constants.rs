use anchor_lang::prelude::*;

#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

#[constant]
pub const WITHDRAWAL_SEED: &[u8] = b"withdrawal";

#[constant]
pub const CONFIG_CHANGE_SEED: &[u8] = b"config";

#[constant]
pub const MIN_DELAY_SECONDS: i64 = 60 * 60;

#[constant]
pub const MAX_DELAY_SECONDS: i64 = 30 * 24 * 60 * 60;
