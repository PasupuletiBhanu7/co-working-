import { formatCurrency } from '../../../utils/currency';

export default function PropertyFinanceTab({
  payments,
  bookings,
  onExportCsv,
  settleModal,
  setSettleModal,
  settleMethod,
  setSettleMethod,
  depositNotes,
  setDepositNotes,
  onSettleDeposit,
}) {
  const totalCollected = payments
    .filter((p) => p.status === 'Paid' || p.status === 'Settled')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>
            GST Tax Invoices &amp; Revenue Ledger
          </h3>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#64748B' }}>
            Total Collected: <strong>{formatCurrency(totalCollected)}</strong> across {payments.length} transactions
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCsv}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            border: '1px solid #CBD5E1',
            backgroundColor: '#F8FAFC',
            fontWeight: 700,
            fontSize: '0.84rem',
            cursor: 'pointer',
          }}
        >
          Export GST CSV
        </button>
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h4 style={{ margin: '0 0 0.75rem', color: '#0F172A' }}>Recent Payments &amp; Deposit Settlements</h4>
        {payments.length === 0 ? (
          <p style={{ margin: 0, color: '#64748B', fontSize: '0.88rem' }}>No payment records yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {payments.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.85rem',
                }}
              >
                <div>
                  <strong>{p.id}</strong> · Booking {p.bookingId} · {formatCurrency(p.amount || 0)} ({p.method || 'UPI'})
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, color: p.status === 'Paid' ? '#065F46' : '#92400E' }}>
                    {p.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSettleModal(p)}
                    style={{
                      padding: '0.3rem 0.7rem',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Settle Deposit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {settleModal && (
        <div
          onClick={() => setSettleModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 220,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem',
              maxWidth: '420px',
              width: '100%',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <h3 style={{ margin: 0 }}>Post-Event Deposit Settlement</h3>
            <div style={{ fontSize: '0.85rem', color: '#475569' }}>
              Payment Ref: <strong>{settleModal.id}</strong> · Booking {settleModal.bookingId}
            </div>
            <select
              value={settleMethod}
              onChange={(e) => setSettleMethod(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            >
              <option value="UPI">UPI Refund</option>
              <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
              <option value="Card Reversal">Card Reversal</option>
            </select>
            <textarea
              rows={2}
              placeholder="Inspection & settlement notes..."
              value={depositNotes}
              onChange={(e) => setDepositNotes(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setSettleModal(null)}
                style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#fff' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSettleDeposit && onSettleDeposit(settleModal)}
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#10B981', color: '#fff', fontWeight: 700 }}
              >
                Confirm Settlement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
