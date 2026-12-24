import { useEffect, useState } from 'react';
import { spaceService } from '../../services/spaceService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { SPACE_CATEGORIES, getSpaceCategoryLabel } from '../../utils/constants';
import SupportInbox from './SupportInbox';
import PropertyOverviewTab from './property/PropertyOverviewTab';
import PropertySpacesTab from './property/PropertySpacesTab';
import PropertyBookingsTab from './property/PropertyBookingsTab';
import PropertyFinanceTab from './property/PropertyFinanceTab';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'spaces', label: 'Spaces & Dates' },
  { id: 'bookings', label: 'Bookings & Visits' },
  { id: 'finance', label: 'GST & Finance' },
  { id: 'support', label: 'Support Inbox' },
];

export default function PropertyAdminView({ propertyId }) {
  const [spaces, setSpaces] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [siteVisits, setSiteVisits] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [blockedDates, setBlockedDates] = useState({});
  const [newBlockDate, setNewBlockDate] = useState('');
  const [selectedSpaceForBlock, setSelectedSpaceForBlock] = useState('');
  const [feedback, setFeedback] = useState('');
  const [editingSpace, setEditingSpace] = useState(null);
  const [viewingBooking, setViewingBooking] = useState(null);
  const [settleModal, setSettleModal] = useState(null);
  const [settleMethod, setSettleMethod] = useState('UPI');
  const [depositNotes, setDepositNotes] = useState('');

  const [newSpace, setNewSpace] = useState({
    name: '',
    category: SPACE_CATEGORIES.COWORKING,
    subType: 'Hot Desk',
    city: 'Bengaluru',
    capacity: 20,
    dailyRate: 1000,
    operatingHours: '09:00 AM - 09:00 PM',
  });

  useEffect(() => {
    Promise.all([
      spaceService.getSpaces(propertyId ? { propertyId } : {}).catch(() => []),
      bookingService.getBookings(propertyId ? { propertyId } : {}).catch(() => []),
      paymentService.getPayments().catch(() => []),
      spaceService.getSiteVisits().catch(() => []),
    ]).then(([sData, bData, pData, vData]) => {
      const sList = Array.isArray(sData) ? sData : [];
      setSpaces(sList);
      setBookings(Array.isArray(bData) ? bData : []);
      setPayments(Array.isArray(pData) ? pData : []);
      setSiteVisits(Array.isArray(vData) ? vData : []);
      if (sList.length > 0) setSelectedSpaceForBlock(sList[0].id);
    });
  }, [propertyId]);

  const handleCreateSpace = async (e) => {
    e.preventDefault();
    if (!newSpace.name.trim()) return;
    const created = await spaceService.createSpace({
      propertyId: propertyId || 'prop_01',
      propertyName: 'UrbanHub Bengaluru',
      category: newSpace.category,
      subType: newSpace.subType,
      name: newSpace.name,
      city: newSpace.city,
      address: `${newSpace.city} Central`,
      capacity: Number(newSpace.capacity),
      operatingHours: newSpace.operatingHours,
      pricing: { daily: Number(newSpace.dailyRate), currency: 'INR' },
      amenities: ['Wi-Fi', 'Power Backup'],
      includedItems: ['Standard Access'],
      optionalAddOns: [],
      rules: ['Standard venue rules apply'],
      images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80'],
    });
    setSpaces((prev) => [created, ...prev]);
    setNewSpace({ ...newSpace, name: '' });
    setFeedback(`Added "${created.name}" (${getSpaceCategoryLabel(created.category)}).`);
  };

  const handleBookingDecision = async (bookingId, status) => {
    const extra = status === 'Rejected' ? { rejectionReason: 'Declined by Property Admin' } : {};
    const updated = await bookingService.updateBookingStatus(bookingId, status, extra);
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
    setFeedback(`Booking ${bookingId} updated to "${status}".`);
  };

  const handleBlockDate = () => {
    if (!selectedSpaceForBlock || !newBlockDate) return;
    setBlockedDates((prev) => ({
      ...prev,
      [selectedSpaceForBlock]: [...(prev[selectedSpaceForBlock] || []), newBlockDate],
    }));
    setNewBlockDate('');
    setFeedback(`Blocked ${newBlockDate} for selected space.`);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSpace) return;
    const updated = await spaceService.updateSpace(editingSpace.id, {
      name: editingSpace.name,
      city: editingSpace.city,
      subType: editingSpace.subType,
      description: editingSpace.description,
      operatingHours: editingSpace.operatingHours,
      capacity: Number(editingSpace.capacity),
      pricing: editingSpace.pricing,
      includedItems: (editingSpace.includedItemsText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      rules: (editingSpace.rulesText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setSpaces((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setFeedback(`Updated "${updated.name}" successfully.`);
    setEditingSpace(null);
  };

  const handleVirtualTourUpdated = (updated, message) => {
    setSpaces((prev) => prev.map((space) => (space.id === updated.id ? updated : space)));
    setFeedback(message);
  };

  const handleExportCsv = () => {
    const headers = ['Booking Ref', 'Date', 'Customer', 'Amount', 'Status'];
    const rows = bookings.map((b) => [
      b.id,
      b.startDate || '',
      b.customerName || '',
      b.totalAmount || 0,
      b.status || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'property-gst-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported GST CSV report.');
  };

  const handleSettleDeposit = (payment) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === payment.id ? { ...p, status: 'Settled' } : p))
    );
    setFeedback(`Deposit settled for ${payment.id} via ${settleMethod}.`);
    setSettleModal(null);
    setDepositNotes('');
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '999px',
              border: activeTab === tab.id ? 'none' : '1px solid #CBD5E1',
              backgroundColor: activeTab === tab.id ? '#0F172A' : '#FFFFFF',
              color: activeTab === tab.id ? '#FFFFFF' : '#334155',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          {feedback}
        </div>
      )}

      {activeTab === 'overview' && (
        <PropertyOverviewTab
          spaces={spaces}
          bookings={bookings}
          payments={payments}
          siteVisits={siteVisits}
          onSelectTab={setActiveTab}
        />
      )}

      {activeTab === 'spaces' && (
        <PropertySpacesTab
          spaces={spaces}
          newSpace={newSpace}
          setNewSpace={setNewSpace}
          onCreateSpace={handleCreateSpace}
          editingSpace={editingSpace}
          setEditingSpace={setEditingSpace}
          onSaveEdit={handleSaveEdit}
          onVirtualTourUpdated={handleVirtualTourUpdated}
          selectedSpaceForBlock={selectedSpaceForBlock}
          setSelectedSpaceForBlock={setSelectedSpaceForBlock}
          newBlockDate={newBlockDate}
          setNewBlockDate={setNewBlockDate}
          blockedDates={blockedDates}
          onBlockDate={handleBlockDate}
        />
      )}

      {activeTab === 'bookings' && (
        <PropertyBookingsTab
          bookings={bookings}
          siteVisits={siteVisits}
          onBookingDecision={handleBookingDecision}
          viewingBooking={viewingBooking}
          setViewingBooking={setViewingBooking}
        />
      )}

      {activeTab === 'finance' && (
        <PropertyFinanceTab
          payments={payments}
          bookings={bookings}
          onExportCsv={handleExportCsv}
          settleModal={settleModal}
          setSettleModal={setSettleModal}
          settleMethod={settleMethod}
          setSettleMethod={setSettleMethod}
          depositNotes={depositNotes}
          setDepositNotes={setDepositNotes}
          onSettleDeposit={handleSettleDeposit}
        />
      )}

      {activeTab === 'support' && <SupportInbox />}
    </div>
  );
}
