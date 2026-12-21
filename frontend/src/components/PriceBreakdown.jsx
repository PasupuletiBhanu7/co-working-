import { formatCurrency } from '../utils/currency';

export default function PriceBreakdown({
  space,
  baseAmount = 0,
  selectedAddOns = [],
  discount = 0,
  promoCode = '',
  advancePercent = 100,
  theme,
}) {
  const addOnsTotal = selectedAddOns.reduce((sum, item) => sum + (item.price || 0), 0);
  const subtotal = Math.max(0, baseAmount + addOnsTotal - discount);
  const tax = Math.round(subtotal * 0.18);
  const grandTotal = subtotal + tax;
  const advanceDue = Math.round((grandTotal * advancePercent) / 100);
  const remainingDue = grandTotal - advanceDue;

  return (
    <div
      style={{
        backgroundColor: theme.cardBg,
        border: `1px solid ${theme.cardBorder}`,
        borderRadius: '12px',
        padding: '1.25rem',
      }}
    >
      <h3 style={{ marginTop: 0, color: theme.headingColor, fontSize: '1.1rem' }}>
        Price Breakdown &amp; Policies
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Base Rate / Package</span>
          <strong>{formatCurrency(baseAmount)}</strong>
        </div>

        {selectedAddOns.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.mutedColor }}>
            <span>Optional Add-ons ({selectedAddOns.length})</span>
            <span>+{formatCurrency(addOnsTotal)}</span>
          </div>
        )}

        {discount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d', fontWeight: 600 }}>
            <span>{promoCode ? `Promo Discount (${promoCode})` : 'Discount'}</span>
            <span>-{formatCurrency(discount)}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', color: theme.mutedColor }}>
          <span>CGST (9%) + SGST (9%)</span>
          <span>{formatCurrency(tax)}</span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: `1px solid ${theme.cardBorder}`,
            paddingTop: '0.5rem',
            fontWeight: 700,
            fontSize: '1rem',
            color: theme.headingColor,
          }}
        >
          <span>Total Amount</span>
          <span>{formatCurrency(grandTotal)}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: theme.accentText, fontWeight: 600 }}>
          <span>Advance Due Now ({advancePercent}%)</span>
          <span>{formatCurrency(advanceDue)}</span>
        </div>

        {remainingDue > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: theme.mutedColor }}>
            <span>Remaining Balance (Due at Venue)</span>
            <span>{formatCurrency(remainingDue)}</span>
          </div>
        )}
      </div>

      {/* Included vs Extra */}
      <div style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '0.85rem', marginBottom: '0.85rem' }}>
        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: theme.headingColor, marginBottom: '0.3rem' }}>
          Included in Base Price
        </div>
        <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.82rem', color: '#15803d', lineHeight: 1.5 }}>
          {(space?.includedItems || []).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {/* Cancellation & Rules */}
      <div style={{ borderTop: `1px solid ${theme.cardBorder}`, paddingTop: '0.85rem', fontSize: '0.8rem', color: theme.mutedColor }}>
        <div style={{ fontWeight: 700, color: theme.headingColor, marginBottom: '0.25rem' }}>
          Cancellation &amp; Venue Rules
        </div>
        <p style={{ margin: '0 0 0.4rem' }}>
          Free cancellation up to 24h before Co-Working slots; 7 days prior for Banquet Halls (50% advance refundable).
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.1rem', lineHeight: 1.45 }}>
          {(space?.rules || []).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
