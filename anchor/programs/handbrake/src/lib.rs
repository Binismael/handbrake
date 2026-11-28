pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4");

/// HandBrake: a SOL vault where every withdrawal waits out a fixed delay,
/// during which an independent guardian can cancel it.
#[program]
pub mod handbrake {
    use super::*;

    pub fn create_vault(ctx: Context<CreateVault>, guardian: Pubkey, delay_seconds: i64) -> Result<()> {
        instructions::create_vault::handle_create_vault(ctx, guardian, delay_seconds)
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        instructions::deposit::handle_deposit(ctx, amount)
    }

    pub fn request_withdrawal(
        ctx: Context<RequestWithdrawal>,
        amount: u64,
        destination: Pubkey,
    ) -> Result<()> {
        instructions::request_withdrawal::handle_request_withdrawal(ctx, amount, destination)
    }

    pub fn cancel_withdrawal(ctx: Context<CancelWithdrawal>) -> Result<()> {
        instructions::cancel_withdrawal::handle_cancel_withdrawal(ctx)
    }

    pub fn execute_withdrawal(ctx: Context<ExecuteWithdrawal>) -> Result<()> {
        instructions::execute_withdrawal::handle_execute_withdrawal(ctx)
    }

    pub fn propose_config_change(
        ctx: Context<ProposeConfigChange>,
        new_guardian: Pubkey,
        new_delay_seconds: i64,
    ) -> Result<()> {
        instructions::config_change::handle_propose_config_change(ctx, new_guardian, new_delay_seconds)
    }

    pub fn cancel_config_change(ctx: Context<CancelConfigChange>) -> Result<()> {
        instructions::config_change::handle_cancel_config_change(ctx)
    }

    pub fn apply_config_change(ctx: Context<ApplyConfigChange>) -> Result<()> {
        instructions::config_change::handle_apply_config_change(ctx)
    }
}
