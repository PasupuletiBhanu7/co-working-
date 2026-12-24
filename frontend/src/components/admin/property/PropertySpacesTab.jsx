import { useState } from 'react';
import { SPACE_CATEGORIES, COWORKING_SUBTYPES, FUNCTION_HALL_SUBTYPES, getSpaceCategoryLabel } from '../../../utils/constants';
import { formatCurrency } from '../../../utils/currency';
import VirtualTourManager from '../VirtualTourManager';

export default function PropertySpacesTab({
  spaces,
  newSpace,
  setNewSpace,
  onCreateSpace,
  editingSpace,
  setEditingSpace,
  onSaveEdit,
  onVirtualTourUpdated,
  selectedSpaceForBlock,
  setSelectedSpaceForBlock,
  newBlockDate,
  setNewBlockDate,
  blockedDates,
  onBlockDate,
}) {
  const [managingTourSpace, setManagingTourSpace] = useState(null);
  const subTypeOptions =
    newSpace.category === SPACE_CATEGORIES.COWORKING ? COWORKING_SUBTYPES : FUNCTION_HALL_SUBTYPES;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Create Space Form */}
      <form
        onSubmit={onCreateSpace}
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Add New Space / Venue
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '0.75rem',
          }}
        >
          <input
            placeholder="Space Name"
            value={newSpace.name}
            onChange={(e) => setNewSpace({ ...newSpace, name: e.target.value })}
            required
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <select
            value={newSpace.category}
            onChange={(e) => {
              const cat = e.target.value;
              const defaultSub =
                cat === SPACE_CATEGORIES.COWORKING ? COWORKING_SUBTYPES[0] : FUNCTION_HALL_SUBTYPES[0];
              setNewSpace({ ...newSpace, category: cat, subType: defaultSub });
            }}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          >
            <option value={SPACE_CATEGORIES.COWORKING}>{SPACE_CATEGORIES.COWORKING}</option>
            <option value={SPACE_CATEGORIES.FUNCTION_HALL}>{getSpaceCategoryLabel(SPACE_CATEGORIES.FUNCTION_HALL)}</option>
          </select>
          <select
            value={newSpace.subType}
            onChange={(e) => setNewSpace({ ...newSpace, subType: e.target.value })}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          >
            {subTypeOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <input
            placeholder="City"
            value={newSpace.city}
            onChange={(e) => setNewSpace({ ...newSpace, city: e.target.value })}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <input
            type="number"
            min="1"
            placeholder="Capacity"
            value={newSpace.capacity}
            onChange={(e) => setNewSpace({ ...newSpace, capacity: e.target.value })}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <input
            type="number"
            min="100"
            placeholder="Daily Rate (INR)"
            value={newSpace.dailyRate}
            onChange={(e) => setNewSpace({ ...newSpace, dailyRate: e.target.value })}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
        </div>
        <button
          type="submit"
          style={{
            marginTop: '0.85rem',
            padding: '0.55rem 1.15rem',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#2563EB',
            color: '#FFFFFF',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          + Add Space
        </button>
      </form>

      {/* Block / Muhurtham Dates */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Availability &amp; Blocked Dates
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <select
            value={selectedSpaceForBlock}
            onChange={(e) => setSelectedSpaceForBlock(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1', minWidth: '200px' }}
          >
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.city})
              </option>
            ))}
          </select>
          <input
            type="date"
            value={newBlockDate}
            onChange={(e) => setNewBlockDate(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <button
            type="button"
            onClick={onBlockDate}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Block Date
          </button>
        </div>
        {(blockedDates[selectedSpaceForBlock] || []).length > 0 && (
          <div style={{ marginTop: '0.65rem', fontSize: '0.84rem', color: '#475569' }}>
            Blocked: {(blockedDates[selectedSpaceForBlock] || []).join(', ')}
          </div>
        )}
      </div>

      {/* Spaces List */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '14px',
          padding: '1.15rem',
        }}
      >
        <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', color: '#0F172A' }}>
          Managed Spaces ({spaces.length})
        </h3>
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {spaces.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                padding: '0.8rem',
                borderRadius: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>
                  {s.name} <span style={{ fontWeight: 500, color: '#64748B' }}>({s.subType})</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                  {s.city} · Capacity: {s.capacity} · {formatCurrency(s.pricing?.daily || 0)}/day
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() =>
                    setEditingSpace({
                      ...s,
                      includedItemsText: (s.includedItems || []).join('\n'),
                      rulesText: (s.rules || []).join('\n'),
                    })
                  }
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setManagingTourSpace(s)}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #BFDBFE',
                    backgroundColor: '#EFF6FF',
                    color: '#1D4ED8',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  360° Tour
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Space Modal */}
      {editingSpace && (
        <div
          onClick={() => setEditingSpace(null)}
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
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={onSaveEdit}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem',
              maxWidth: '500px',
              width: '100%',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <h3 style={{ margin: 0 }}>Edit {editingSpace.name}</h3>
            <input
              value={editingSpace.name}
              onChange={(e) => setEditingSpace({ ...editingSpace, name: e.target.value })}
              placeholder="Space Name"
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <input
                type="number"
                value={editingSpace.capacity}
                onChange={(e) => setEditingSpace({ ...editingSpace, capacity: e.target.value })}
                placeholder="Capacity"
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
              <input
                type="number"
                value={editingSpace.pricing?.daily || 0}
                onChange={(e) =>
                  setEditingSpace({
                    ...editingSpace,
                    pricing: { ...editingSpace.pricing, daily: Number(e.target.value) },
                  })
                }
                placeholder="Daily Rate"
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
              />
            </div>
            <textarea
              rows={2}
              value={editingSpace.rulesText}
              onChange={(e) => setEditingSpace({ ...editingSpace, rulesText: e.target.value })}
              placeholder="Venue rules (one per line)"
              style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #CBD5E1' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setEditingSpace(null)}
                style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#fff' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563EB', color: '#fff', fontWeight: 700 }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
      {managingTourSpace && (
        <VirtualTourManager
          space={managingTourSpace}
          onClose={() => setManagingTourSpace(null)}
          onUpdated={(updated, message) => {
            onVirtualTourUpdated(updated, message);
            setManagingTourSpace(updated);
          }}
        />
      )}
    </div>
  );
}
