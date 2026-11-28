use {
    anchor_lang::{
        error::ERROR_CODE_OFFSET,
        prelude::{Clock, Pubkey},
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, Space, ToAccountMetas,
    },
    handbrake::{error::HandbrakeError, state::*, CONFIG_CHANGE_SEED, VAULT_SEED, WITHDRAWAL_SEED},
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

const SOL: u64 = 1_000_000_000;
const DELAY: i64 = 24 * 60 * 60;
const MIN_DELAY: i64 = 60 * 60;

struct Env {
    svm: LiteSVM,
    owner: Keypair,
    guardian: Keypair,
    attacker: Keypair,
    vault: Pubkey,
}

fn pid() -> Pubkey {
    handbrake::id()
}

fn vault_pda(owner: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[VAULT_SEED, owner.as_ref()], &pid()).0
}

fn withdrawal_pda(vault: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(&[WITHDRAWAL_SEED, vault.as_ref(), &id.to_le_bytes()], &pid()).0
}

fn send(svm: &mut LiteSVM, ix: Instruction, signer: &Keypair) -> Result<(), String> {
    svm.expire_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&signer.pubkey()), &svm.latest_blockhash());
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &[signer]).unwrap();
    svm.send_transaction(tx).map(|_| ()).map_err(|e| format!("{:?}", e.err))
}

fn custom(err: HandbrakeError) -> String {
    format!("Custom({})", ERROR_CODE_OFFSET + err as u32)
}

fn assert_err(res: Result<(), String>, expected: HandbrakeError) {
    let msg = res.expect_err("transaction should fail");
    assert!(msg.contains(&custom(expected)), "expected {:?}, got {msg}", expected);
}

fn warp(svm: &mut LiteSVM, seconds: i64) {
    let mut clock = svm.get_sysvar::<Clock>();
    clock.unix_timestamp += seconds;
    svm.set_sysvar(&clock);
}

fn read<T: AccountDeserialize>(svm: &LiteSVM, key: &Pubkey) -> T {
    let acc = svm.get_account(key).unwrap();
    T::try_deserialize(&mut acc.data.as_slice()).unwrap()
}

fn lamports(svm: &LiteSVM, key: &Pubkey) -> u64 {
    svm.get_account(key).map(|a| a.lamports).unwrap_or(0)
}

fn create_vault_ix(owner: &Pubkey, guardian: Pubkey, delay_seconds: i64) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::CreateVault { guardian, delay_seconds }.data(),
        handbrake::accounts::CreateVault {
            owner: *owner,
            vault: vault_pda(owner),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn deposit_ix(depositor: &Pubkey, vault: Pubkey, amount: u64) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::Deposit { amount }.data(),
        handbrake::accounts::Deposit {
            depositor: *depositor,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn request_ix(owner: &Pubkey, vault: Pubkey, id: u64, amount: u64, destination: Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::RequestWithdrawal { amount, destination }.data(),
        handbrake::accounts::RequestWithdrawal {
            owner: *owner,
            vault,
            withdrawal: withdrawal_pda(&vault, id),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn cancel_ix(authority: &Pubkey, vault: Pubkey, id: u64) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::CancelWithdrawal {}.data(),
        handbrake::accounts::CancelWithdrawal {
            authority: *authority,
            vault,
            withdrawal: withdrawal_pda(&vault, id),
        }
        .to_account_metas(None),
    )
}

fn execute_ix(owner: &Pubkey, vault: Pubkey, id: u64, destination: Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::ExecuteWithdrawal {}.data(),
        handbrake::accounts::ExecuteWithdrawal {
            owner: *owner,
            vault,
            withdrawal: withdrawal_pda(&vault, id),
            destination,
        }
        .to_account_metas(None),
    )
}

fn setup() -> Env {
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/handbrake.so"));
    svm.add_program(pid(), bytes).unwrap();
    let owner = Keypair::new();
    let guardian = Keypair::new();
    let attacker = Keypair::new();
    for k in [&owner, &guardian, &attacker] {
        svm.airdrop(&k.pubkey(), 100 * SOL).unwrap();
    }
    let vault = vault_pda(&owner.pubkey());
    Env { svm, owner, guardian, attacker, vault }
}

fn funded_vault(deposit: u64) -> Env {
    let mut e = setup();
    send(&mut e.svm, create_vault_ix(&e.owner.pubkey(), e.guardian.pubkey(), DELAY), &e.owner).unwrap();
    send(&mut e.svm, deposit_ix(&e.owner.pubkey(), e.vault, deposit), &e.owner).unwrap();
    e
}

#[test]
fn creates_vault_with_fixed_config() {
    let mut e = setup();
    send(&mut e.svm, create_vault_ix(&e.owner.pubkey(), e.guardian.pubkey(), DELAY), &e.owner).unwrap();
    let v: Vault = read(&e.svm, &e.vault);
    assert_eq!(v.owner, e.owner.pubkey());
    assert_eq!(v.guardian, e.guardian.pubkey());
    assert_eq!(v.delay_seconds, DELAY);
    assert_eq!(v.locked_lamports, 0);

    let again = send(&mut e.svm, create_vault_ix(&e.owner.pubkey(), e.attacker.pubkey(), DELAY), &e.owner);
    assert!(again.is_err(), "a second vault for the same owner must fail");
    let v: Vault = read(&e.svm, &e.vault);
    assert_eq!(v.guardian, e.guardian.pubkey(), "guardian cannot be replaced");
}

#[test]
fn rejects_invalid_vault_config() {
    let mut e = setup();
    let owner = e.owner.pubkey();
    assert_err(send(&mut e.svm, create_vault_ix(&owner, owner, DELAY), &e.owner), HandbrakeError::GuardianIsOwner);
    assert_err(send(&mut e.svm, create_vault_ix(&owner, e.guardian.pubkey(), 59 * 60), &e.owner), HandbrakeError::InvalidDelay);
    assert_err(
        send(&mut e.svm, create_vault_ix(&owner, e.guardian.pubkey(), 31 * 24 * 3600), &e.owner),
        HandbrakeError::InvalidDelay,
    );
    assert_err(send(&mut e.svm, create_vault_ix(&owner, e.guardian.pubkey(), -1), &e.owner), HandbrakeError::InvalidDelay);
}

#[test]
fn deposit_moves_sol_into_vault() {
    let mut e = funded_vault(10 * SOL);
    let before = lamports(&e.svm, &e.vault);
    send(&mut e.svm, deposit_ix(&e.attacker.pubkey(), e.vault, SOL), &e.attacker).unwrap();
    assert_eq!(lamports(&e.svm, &e.vault), before + SOL, "anyone may top up a vault");
    assert_err(send(&mut e.svm, deposit_ix(&e.owner.pubkey(), e.vault, 0), &e.owner), HandbrakeError::ZeroAmount);
}

#[test]
fn owner_withdraws_only_after_delay() {
    let mut e = funded_vault(10 * SOL);
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, 4 * SOL, dest), &e.owner).unwrap();

    let w: Withdrawal = read(&e.svm, &withdrawal_pda(&e.vault, 0));
    assert_eq!(w.status, WithdrawalStatus::Pending);
    assert_eq!(w.unlocks_at, w.requested_at + DELAY);
    assert_eq!(read::<Vault>(&e.svm, &e.vault).locked_lamports, 4 * SOL);

    assert_err(send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner), HandbrakeError::DelayNotElapsed);
    warp(&mut e.svm, DELAY - 1);
    assert_err(send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner), HandbrakeError::DelayNotElapsed);

    warp(&mut e.svm, 1);
    let vault_before = lamports(&e.svm, &e.vault);
    send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner).unwrap();
    assert_eq!(lamports(&e.svm, &dest), 4 * SOL);
    assert_eq!(lamports(&e.svm, &e.vault), vault_before - 4 * SOL);
    let w: Withdrawal = read(&e.svm, &withdrawal_pda(&e.vault, 0));
    assert_eq!(w.status, WithdrawalStatus::Executed);
    assert_eq!(read::<Vault>(&e.svm, &e.vault).locked_lamports, 0);

    assert_err(send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner), HandbrakeError::NotPending);
    assert_eq!(lamports(&e.svm, &dest), 4 * SOL, "double execution must not pay twice");
}

#[test]
fn stolen_owner_key_is_stopped_by_guardian() {
    let mut e = funded_vault(10 * SOL);
    let thief_dest = e.attacker.pubkey();
    let thief_before = lamports(&e.svm, &thief_dest);
    // The thief holds the owner key and drains everything available.
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, 10 * SOL, thief_dest), &e.owner).unwrap();

    warp(&mut e.svm, 60);
    send(&mut e.svm, cancel_ix(&e.guardian.pubkey(), e.vault, 0), &e.guardian).unwrap();
    let w: Withdrawal = read(&e.svm, &withdrawal_pda(&e.vault, 0));
    assert_eq!(w.status, WithdrawalStatus::Cancelled);
    assert_eq!(w.resolved_by, e.guardian.pubkey());

    warp(&mut e.svm, DELAY);
    assert_err(send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, thief_dest), &e.owner), HandbrakeError::NotPending);
    assert_eq!(lamports(&e.svm, &thief_dest), thief_before, "thief received nothing");
    assert_eq!(read::<Vault>(&e.svm, &e.vault).locked_lamports, 0, "cancelled funds are unlocked");
}

#[test]
fn outsiders_cannot_cancel_execute_or_request() {
    let mut e = funded_vault(10 * SOL);
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, SOL, dest), &e.owner).unwrap();

    assert_err(send(&mut e.svm, cancel_ix(&e.attacker.pubkey(), e.vault, 0), &e.attacker), HandbrakeError::UnauthorizedCanceller);

    warp(&mut e.svm, DELAY);
    assert!(send(&mut e.svm, execute_ix(&e.attacker.pubkey(), e.vault, 0, dest), &e.attacker).is_err());
    assert!(
        send(&mut e.svm, execute_ix(&e.guardian.pubkey(), e.vault, 0, dest), &e.guardian).is_err(),
        "guardian can never move funds"
    );
    assert!(send(&mut e.svm, request_ix(&e.attacker.pubkey(), e.vault, 1, SOL, e.attacker.pubkey()), &e.attacker).is_err());
    assert!(send(&mut e.svm, request_ix(&e.guardian.pubkey(), e.vault, 1, SOL, e.guardian.pubkey()), &e.guardian).is_err());
    assert_eq!(lamports(&e.svm, &dest), 0);
}

#[test]
fn execution_pays_only_the_requested_destination() {
    let mut e = funded_vault(10 * SOL);
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, SOL, dest), &e.owner).unwrap();
    warp(&mut e.svm, DELAY);
    assert_err(
        send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, e.attacker.pubkey()), &e.owner),
        HandbrakeError::DestinationMismatch,
    );
    send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner).unwrap();
    assert_eq!(lamports(&e.svm, &dest), SOL);
}

#[test]
fn cancellation_window_closes_at_unlock() {
    let mut e = funded_vault(10 * SOL);
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, SOL, dest), &e.owner).unwrap();
    warp(&mut e.svm, DELAY);
    assert_err(
        send(&mut e.svm, cancel_ix(&e.guardian.pubkey(), e.vault, 0), &e.guardian),
        HandbrakeError::CancellationWindowClosed,
    );
}

#[test]
fn owner_may_cancel_own_request() {
    let mut e = funded_vault(10 * SOL);
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, SOL, e.owner.pubkey()), &e.owner).unwrap();
    send(&mut e.svm, cancel_ix(&e.owner.pubkey(), e.vault, 0), &e.owner).unwrap();
    assert_err(send(&mut e.svm, cancel_ix(&e.guardian.pubkey(), e.vault, 0), &e.guardian), HandbrakeError::NotPending);
}

#[test]
fn pending_requests_cannot_overcommit_balance() {
    let mut e = funded_vault(10 * SOL);
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, 6 * SOL, dest), &e.owner).unwrap();
    assert_err(
        send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 1, 5 * SOL, dest), &e.owner),
        HandbrakeError::InsufficientAvailableBalance,
    );
    send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 1, 4 * SOL, dest), &e.owner).unwrap();
    assert_err(
        send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 2, 1, dest), &e.owner),
        HandbrakeError::InsufficientAvailableBalance,
    );

    warp(&mut e.svm, DELAY);
    send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 0, dest), &e.owner).unwrap();
    send(&mut e.svm, execute_ix(&e.owner.pubkey(), e.vault, 1, dest), &e.owner).unwrap();
    assert_eq!(lamports(&e.svm, &dest), 10 * SOL);

    let rent_floor = e.svm.minimum_balance_for_rent_exemption(8 + Vault::INIT_SPACE);
    assert_eq!(lamports(&e.svm, &e.vault), rent_floor, "vault keeps only its rent reserve");
}

#[test]
fn rejects_zero_and_self_destination() {
    let mut e = funded_vault(10 * SOL);
    assert_err(
        send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, 0, e.owner.pubkey()), &e.owner),
        HandbrakeError::ZeroAmount,
    );
    assert_err(
        send(&mut e.svm, request_ix(&e.owner.pubkey(), e.vault, 0, SOL, e.vault), &e.owner),
        HandbrakeError::InvalidDestination,
    );
}

fn config_pda(vault: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[CONFIG_CHANGE_SEED, vault.as_ref()], &pid()).0
}

fn propose_ix(owner: &Pubkey, vault: Pubkey, new_guardian: Pubkey, new_delay_seconds: i64) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::ProposeConfigChange { new_guardian, new_delay_seconds }.data(),
        handbrake::accounts::ProposeConfigChange {
            owner: *owner,
            vault,
            config_change: config_pda(&vault),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    )
}

fn cancel_config_ix(authority: &Pubkey, owner: &Pubkey, vault: Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::CancelConfigChange {}.data(),
        handbrake::accounts::CancelConfigChange {
            authority: *authority,
            owner: *owner,
            vault,
            config_change: config_pda(&vault),
        }
        .to_account_metas(None),
    )
}

fn apply_config_ix(owner: &Pubkey, vault: Pubkey) -> Instruction {
    Instruction::new_with_bytes(
        pid(),
        &handbrake::instruction::ApplyConfigChange {}.data(),
        handbrake::accounts::ApplyConfigChange { owner: *owner, vault, config_change: config_pda(&vault) }
            .to_account_metas(None),
    )
}

#[test]
fn config_change_applies_only_after_current_delay() {
    let mut e = funded_vault(SOL);
    let owner = e.owner.pubkey();
    let new_guardian = Keypair::new().pubkey();
    send(&mut e.svm, propose_ix(&owner, e.vault, new_guardian, 2 * DELAY), &e.owner).unwrap();

    let c: ConfigChange = read(&e.svm, &config_pda(&e.vault));
    assert_eq!(c.effective_at, c.proposed_at + DELAY, "waits the current delay, not the new one");
    assert!(send(&mut e.svm, propose_ix(&owner, e.vault, new_guardian, DELAY), &e.owner).is_err(), "one change at a time");

    warp(&mut e.svm, DELAY - 1);
    assert_err(send(&mut e.svm, apply_config_ix(&owner, e.vault), &e.owner), HandbrakeError::ConfigChangeNotReady);
    warp(&mut e.svm, 1);
    send(&mut e.svm, apply_config_ix(&owner, e.vault), &e.owner).unwrap();

    let v: Vault = read(&e.svm, &e.vault);
    assert_eq!(v.guardian, new_guardian);
    assert_eq!(v.delay_seconds, 2 * DELAY);
    assert!(e.svm.get_account(&config_pda(&e.vault)).map_or(true, |a| a.lamports == 0), "change account closed");
}

#[test]
fn stolen_owner_key_cannot_swap_guardian() {
    let mut e = funded_vault(SOL);
    let owner = e.owner.pubkey();
    let thief = e.attacker.pubkey();
    send(&mut e.svm, propose_ix(&owner, e.vault, thief, MIN_DELAY), &e.owner).unwrap();

    warp(&mut e.svm, 60);
    send(&mut e.svm, cancel_config_ix(&e.guardian.pubkey(), &owner, e.vault), &e.guardian).unwrap();
    warp(&mut e.svm, DELAY);
    assert!(send(&mut e.svm, apply_config_ix(&owner, e.vault), &e.owner).is_err());

    let v: Vault = read(&e.svm, &e.vault);
    assert_eq!(v.guardian, e.guardian.pubkey());
    assert_eq!(v.delay_seconds, DELAY);
}

#[test]
fn config_change_permissions_and_validation() {
    let mut e = funded_vault(SOL);
    let owner = e.owner.pubkey();
    let g = e.guardian.pubkey();
    assert_err(send(&mut e.svm, propose_ix(&owner, e.vault, owner, DELAY), &e.owner), HandbrakeError::GuardianIsOwner);
    assert_err(send(&mut e.svm, propose_ix(&owner, e.vault, g, 30), &e.owner), HandbrakeError::InvalidDelay);
    assert_err(send(&mut e.svm, propose_ix(&owner, e.vault, g, DELAY), &e.owner), HandbrakeError::NoConfigChange);
    assert!(send(&mut e.svm, propose_ix(&e.guardian.pubkey(), e.vault, e.attacker.pubkey(), DELAY), &e.guardian).is_err());

    send(&mut e.svm, propose_ix(&owner, e.vault, g, 2 * DELAY), &e.owner).unwrap();
    assert_err(
        send(&mut e.svm, cancel_config_ix(&e.attacker.pubkey(), &owner, e.vault), &e.attacker),
        HandbrakeError::UnauthorizedCanceller,
    );
    assert!(send(&mut e.svm, apply_config_ix(&e.attacker.pubkey(), e.vault), &e.attacker).is_err());

    warp(&mut e.svm, DELAY);
    assert_err(
        send(&mut e.svm, cancel_config_ix(&g, &owner, e.vault), &e.guardian),
        HandbrakeError::CancellationWindowClosed,
    );
    send(&mut e.svm, cancel_config_ix(&owner, &owner, e.vault), &e.owner).unwrap();
    send(&mut e.svm, propose_ix(&owner, e.vault, g, 3 * DELAY), &e.owner).unwrap();
}

#[test]
fn pending_withdrawals_keep_original_unlock_time() {
    let mut e = funded_vault(10 * SOL);
    let owner = e.owner.pubkey();
    let dest = Keypair::new().pubkey();
    send(&mut e.svm, request_ix(&owner, e.vault, 0, SOL, dest), &e.owner).unwrap();
    send(&mut e.svm, propose_ix(&owner, e.vault, e.guardian.pubkey(), MIN_DELAY), &e.owner).unwrap();
    warp(&mut e.svm, DELAY);
    send(&mut e.svm, apply_config_ix(&owner, e.vault), &e.owner).unwrap();

    send(&mut e.svm, request_ix(&owner, e.vault, 1, SOL, dest), &e.owner).unwrap();
    let w: Withdrawal = read(&e.svm, &withdrawal_pda(&e.vault, 1));
    assert_eq!(w.unlocks_at - w.requested_at, MIN_DELAY, "new requests use the new delay");
    send(&mut e.svm, execute_ix(&owner, e.vault, 0, dest), &e.owner).unwrap();
}
