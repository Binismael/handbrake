use anchor_lang::prelude::*;

use crate::{constants::*, error::HandbrakeError, state::*};

#[derive(Accounts)]
pub struct ProposeConfigChange<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(seeds = [VAULT_SEED, owner.key().as_ref()], bump = vault.bump, has_one = owner)]
    pub vault: Account<'info, Vault>,
    #[account(
        init,
        payer = owner,
        space = 8 + ConfigChange::INIT_SPACE,
        seeds = [CONFIG_CHANGE_SEED, vault.key().as_ref()],
        bump
    )]
    pub config_change: Account<'info, ConfigChange>,
    pub system_program: Program<'info, System>,
}

pub fn handle_propose_config_change(
    ctx: Context<ProposeConfigChange>,
    new_guardian: Pubkey,
    new_delay_seconds: i64,
) -> Result<()> {
    let vault = &ctx.accounts.vault;
    require_keys_neq!(new_guardian, vault.owner, HandbrakeError::GuardianIsOwner);
    require!(
        (MIN_DELAY_SECONDS..=MAX_DELAY_SECONDS).contains(&new_delay_seconds),
        HandbrakeError::InvalidDelay
    );
    require!(
        new_guardian != vault.guardian || new_delay_seconds != vault.delay_seconds,
        HandbrakeError::NoConfigChange
    );

    let now = Clock::get()?.unix_timestamp;
    let effective_at = now
        .checked_add(vault.delay_seconds)
        .ok_or(HandbrakeError::Overflow)?;

    let change = &mut ctx.accounts.config_change;
    change.vault = vault.key();
    change.new_guardian = new_guardian;
    change.new_delay_seconds = new_delay_seconds;
    change.proposed_at = now;
    change.effective_at = effective_at;
    change.bump = ctx.bumps.config_change;

    emit!(ConfigChangeProposed {
        vault: vault.key(),
        new_guardian,
        new_delay_seconds,
        effective_at,
        timestamp: now,
    });
    Ok(())
}

#[derive(Accounts)]
pub struct CancelConfigChange<'info> {
    pub authority: Signer<'info>,
    /// CHECK: Receives the closed account's rent; must be the vault owner.
    #[account(mut, address = vault.owner)]
    pub owner: UncheckedAccount<'info>,
    #[account(seeds = [VAULT_SEED, vault.owner.as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        close = owner,
        seeds = [CONFIG_CHANGE_SEED, vault.key().as_ref()],
        bump = config_change.bump,
        has_one = vault
    )]
    pub config_change: Account<'info, ConfigChange>,
}

pub fn handle_cancel_config_change(ctx: Context<CancelConfigChange>) -> Result<()> {
    let authority = ctx.accounts.authority.key();
    let vault = &ctx.accounts.vault;
    let now = Clock::get()?.unix_timestamp;

    if authority == vault.guardian {
        require!(
            now < ctx.accounts.config_change.effective_at,
            HandbrakeError::CancellationWindowClosed
        );
    } else {
        require_keys_eq!(authority, vault.owner, HandbrakeError::UnauthorizedCanceller);
    }

    emit!(ConfigChangeCancelled {
        vault: vault.key(),
        cancelled_by: authority,
        timestamp: now,
    });
    Ok(())
}

#[derive(Accounts)]
pub struct ApplyConfigChange<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(mut, seeds = [VAULT_SEED, owner.key().as_ref()], bump = vault.bump, has_one = owner)]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        close = owner,
        seeds = [CONFIG_CHANGE_SEED, vault.key().as_ref()],
        bump = config_change.bump,
        has_one = vault
    )]
    pub config_change: Account<'info, ConfigChange>,
}

pub fn handle_apply_config_change(ctx: Context<ApplyConfigChange>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let change = &ctx.accounts.config_change;
    require!(now >= change.effective_at, HandbrakeError::ConfigChangeNotReady);

    let vault = &mut ctx.accounts.vault;
    let old_guardian = vault.guardian;
    let old_delay_seconds = vault.delay_seconds;
    vault.guardian = change.new_guardian;
    vault.delay_seconds = change.new_delay_seconds;

    emit!(ConfigChangeApplied {
        vault: vault.key(),
        old_guardian,
        new_guardian: change.new_guardian,
        old_delay_seconds,
        new_delay_seconds: change.new_delay_seconds,
        timestamp: now,
    });
    Ok(())
}
