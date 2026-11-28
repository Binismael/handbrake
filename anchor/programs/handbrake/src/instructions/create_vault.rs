use anchor_lang::prelude::*;

use crate::{constants::*, error::HandbrakeError, state::*};

#[derive(Accounts)]
pub struct CreateVault<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init,
        payer = owner,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, owner.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    pub system_program: Program<'info, System>,
}

pub fn handle_create_vault(
    ctx: Context<CreateVault>,
    guardian: Pubkey,
    delay_seconds: i64,
) -> Result<()> {
    let owner = ctx.accounts.owner.key();
    require_keys_neq!(guardian, owner, HandbrakeError::GuardianIsOwner);
    require!(
        (MIN_DELAY_SECONDS..=MAX_DELAY_SECONDS).contains(&delay_seconds),
        HandbrakeError::InvalidDelay
    );

    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    vault.owner = owner;
    vault.guardian = guardian;
    vault.delay_seconds = delay_seconds;
    vault.created_at = now;
    vault.locked_lamports = 0;
    vault.withdrawal_count = 0;
    vault.bump = ctx.bumps.vault;

    emit!(VaultCreated {
        vault: vault.key(),
        owner,
        guardian,
        delay_seconds,
        timestamp: now,
    });
    Ok(())
}
