use anchor_lang::prelude::*;

use crate::{constants::*, error::HandbrakeError, state::*};

#[derive(Accounts)]
pub struct CancelWithdrawal<'info> {
    pub authority: Signer<'info>,
    #[account(mut, seeds = [VAULT_SEED, vault.owner.as_ref()], bump = vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        seeds = [WITHDRAWAL_SEED, vault.key().as_ref(), &withdrawal.id.to_le_bytes()],
        bump = withdrawal.bump,
        has_one = vault
    )]
    pub withdrawal: Account<'info, Withdrawal>,
}

pub fn handle_cancel_withdrawal(ctx: Context<CancelWithdrawal>) -> Result<()> {
    let authority = ctx.accounts.authority.key();
    let vault = &mut ctx.accounts.vault;
    require!(
        authority == vault.guardian || authority == vault.owner,
        HandbrakeError::UnauthorizedCanceller
    );

    let withdrawal = &mut ctx.accounts.withdrawal;
    require!(
        withdrawal.status == WithdrawalStatus::Pending,
        HandbrakeError::NotPending
    );
    let now = Clock::get()?.unix_timestamp;
    require!(
        now < withdrawal.unlocks_at,
        HandbrakeError::CancellationWindowClosed
    );

    vault.locked_lamports = vault
        .locked_lamports
        .checked_sub(withdrawal.amount)
        .ok_or(HandbrakeError::Overflow)?;
    withdrawal.status = WithdrawalStatus::Cancelled;
    withdrawal.resolved_at = now;
    withdrawal.resolved_by = authority;

    emit!(WithdrawalCancelled {
        vault: vault.key(),
        withdrawal: withdrawal.key(),
        id: withdrawal.id,
        amount: withdrawal.amount,
        cancelled_by: authority,
        timestamp: now,
    });
    Ok(())
}
