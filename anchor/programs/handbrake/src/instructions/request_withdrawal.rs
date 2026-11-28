use anchor_lang::prelude::*;

use crate::{constants::*, error::HandbrakeError, state::*};

#[derive(Accounts)]
pub struct RequestWithdrawal<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref()],
        bump = vault.bump,
        has_one = owner
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        init,
        payer = owner,
        space = 8 + Withdrawal::INIT_SPACE,
        seeds = [WITHDRAWAL_SEED, vault.key().as_ref(), &vault.withdrawal_count.to_le_bytes()],
        bump
    )]
    pub withdrawal: Account<'info, Withdrawal>,
    pub system_program: Program<'info, System>,
}

pub fn handle_request_withdrawal(
    ctx: Context<RequestWithdrawal>,
    amount: u64,
    destination: Pubkey,
) -> Result<()> {
    require!(amount > 0, HandbrakeError::ZeroAmount);
    let vault_key = ctx.accounts.vault.key();
    require_keys_neq!(destination, vault_key, HandbrakeError::InvalidDestination);

    let available = available_lamports(&ctx.accounts.vault)?;
    require!(amount <= available, HandbrakeError::InsufficientAvailableBalance);

    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    let id = vault.withdrawal_count;
    let unlocks_at = now
        .checked_add(vault.delay_seconds)
        .ok_or(HandbrakeError::Overflow)?;

    vault.locked_lamports = vault
        .locked_lamports
        .checked_add(amount)
        .ok_or(HandbrakeError::Overflow)?;
    vault.withdrawal_count = id.checked_add(1).ok_or(HandbrakeError::Overflow)?;

    let withdrawal = &mut ctx.accounts.withdrawal;
    withdrawal.vault = vault_key;
    withdrawal.id = id;
    withdrawal.amount = amount;
    withdrawal.destination = destination;
    withdrawal.requested_at = now;
    withdrawal.unlocks_at = unlocks_at;
    withdrawal.status = WithdrawalStatus::Pending;
    withdrawal.resolved_at = 0;
    withdrawal.resolved_by = Pubkey::default();
    withdrawal.bump = ctx.bumps.withdrawal;

    emit!(WithdrawalRequested {
        vault: vault_key,
        withdrawal: withdrawal.key(),
        id,
        amount,
        destination,
        unlocks_at,
        timestamp: now,
    });
    Ok(())
}

/// Lamports above rent exemption that are not already reserved by pending withdrawals.
pub fn available_lamports(vault: &Account<Vault>) -> Result<u64> {
    let info = vault.to_account_info();
    let rent_floor = Rent::get()?.minimum_balance(info.data_len());
    Ok(info
        .lamports()
        .saturating_sub(rent_floor)
        .saturating_sub(vault.locked_lamports))
}
