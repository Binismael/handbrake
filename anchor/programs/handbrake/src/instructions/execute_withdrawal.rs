use anchor_lang::prelude::*;

use crate::{constants::*, error::HandbrakeError, state::*};

#[derive(Accounts)]
pub struct ExecuteWithdrawal<'info> {
    pub owner: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, owner.key().as_ref()],
        bump = vault.bump,
        has_one = owner
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        seeds = [WITHDRAWAL_SEED, vault.key().as_ref(), &withdrawal.id.to_le_bytes()],
        bump = withdrawal.bump,
        has_one = vault,
        has_one = destination @ HandbrakeError::DestinationMismatch
    )]
    pub withdrawal: Account<'info, Withdrawal>,
    /// CHECK: Only receives lamports; must equal the destination fixed at request time.
    #[account(mut)]
    pub destination: UncheckedAccount<'info>,
}

pub fn handle_execute_withdrawal(ctx: Context<ExecuteWithdrawal>) -> Result<()> {
    let withdrawal = &mut ctx.accounts.withdrawal;
    require!(
        withdrawal.status == WithdrawalStatus::Pending,
        HandbrakeError::NotPending
    );
    let now = Clock::get()?.unix_timestamp;
    require!(now >= withdrawal.unlocks_at, HandbrakeError::DelayNotElapsed);

    let amount = withdrawal.amount;
    let vault = &mut ctx.accounts.vault;
    vault.locked_lamports = vault
        .locked_lamports
        .checked_sub(amount)
        .ok_or(HandbrakeError::Overflow)?;

    let vault_info = vault.to_account_info();
    let rent_floor = Rent::get()?.minimum_balance(vault_info.data_len());
    let remaining = vault_info
        .lamports()
        .checked_sub(amount)
        .ok_or(HandbrakeError::InsufficientAvailableBalance)?;
    require!(
        remaining >= rent_floor,
        HandbrakeError::InsufficientAvailableBalance
    );

    vault_info.sub_lamports(amount)?;
    ctx.accounts.destination.add_lamports(amount)?;

    withdrawal.status = WithdrawalStatus::Executed;
    withdrawal.resolved_at = now;
    withdrawal.resolved_by = ctx.accounts.owner.key();

    emit!(WithdrawalExecuted {
        vault: vault.key(),
        withdrawal: withdrawal.key(),
        id: withdrawal.id,
        amount,
        destination: withdrawal.destination,
        timestamp: now,
    });
    Ok(())
}
