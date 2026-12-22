import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCurrency } from '../utils/currency';
import { cateringService } from '../services/cateringService';

export const CATERING_COURSES = [
  {
    course: 'Welcome Drinks & Soups',
    items: [
      { name: 'Fresh Lime Soda', price: 40, type: 'veg' },
      { name: 'Badam Milk', price: 65, type: 'veg' },
      { name: 'Sweet Corn Soup', price: 55, type: 'veg' },
      { name: 'Hot & Sour Chicken Soup', price: 75, type: 'nonveg' },
    ],
  },
  {
    course: 'Starters',
    items: [
      { name: 'Paneer Tikka', price: 95, type: 'veg' },
      { name: 'Crispy Corn', price: 75, type: 'veg' },
      { name: 'Veg Manchurian', price: 80, type: 'veg' },
      { name: 'Chicken 65', price: 120, type: 'nonveg' },
      { name: 'Apollo Fish', price: 150, type: 'nonveg' },
      { name: 'Mutton Seekh Kebab', price: 180, type: 'nonveg' },
    ],
  },
  {
    course: 'Main Course & Curries',
    items: [
      { name: 'Paneer Butter Masala', price: 110, type: 'veg' },
      { name: 'Dal Makhani', price: 85, type: 'veg' },
      { name: 'Gutti Vankaya', price: 90, type: 'veg' },
      { name: 'Butter Chicken', price: 145, type: 'nonveg' },
      { name: 'Gongura Mutton Curry', price: 195, type: 'nonveg' },
    ],
  },
  {
    course: 'Biryani, Rice & Breads',
    items: [
      { name: 'Veg Dum Biryani', price: 110, type: 'veg' },
      { name: 'Jeera Rice & Rumali Roti', price: 70, type: 'veg' },
      { name: 'Hyderabadi Chicken Dum Biryani', price: 155, type: 'nonveg' },
      { name: 'Mutton Dum Biryani', price: 210, type: 'nonveg' },
    ],
  },
  {
    course: 'Desserts & Live Counters',
    items: [
      { name: 'Gulab Jamun with Ice Cream', price: 75, type: 'veg' },
      { name: 'Double Ka Meetha', price: 70, type: 'veg' },
      { name: 'Qubani Ka Meetha', price: 85, type: 'veg' },
      { name: 'Live Jalebi & Rabri Counter', price: 110, type: 'veg' },
    ],
  },
];

export function calculateCateringSummary(catering, courses = CATERING_COURSES) {
  if (!catering?.enabled) {
    return {
      vegPerPlateCost: 0,
      nonVegPerPlateCost: 0,
      totalCateringCost: 0,
    };
  }

  const selected = catering.selectedDishes || [];
  const allItems = courses.flatMap((course) => course.items || []);

  const vegItemsCost = selected.reduce((sum, name) => {
    const item = allItems.find((i) => i.name === name && i.type === 'veg');
    return sum + (item ? item.price : 0);
  }, 0);

  const nonVegItemsCost = selected.reduce((sum, name) => {
    const item = allItems.find((i) => i.name === name && i.type === 'nonveg');
    return sum + (item ? item.price : 0);
  }, 0);

  const vegPerPlateCost = 350 + vegItemsCost;
  const nonVegPerPlateCost =
    catering.menuType === 'Pure Veg' ? 0 : 500 + vegItemsCost + nonVegItemsCost;

  let totalCateringCost = 0;
  if (catering.menuType === 'Pure Veg') {
    totalCateringCost = (Number(catering.vegPlates) || 0) * vegPerPlateCost;
  } else if (catering.menuType === 'Non-Veg + Veg Feast') {
    totalCateringCost = (Number(catering.nonVegPlates) || 0) * nonVegPerPlateCost;
  } else {
    totalCateringCost =
      (Number(catering.vegPlates) || 0) * vegPerPlateCost +
      (Number(catering.nonVegPlates) || 0) * nonVegPerPlateCost;
  }

  return { vegPerPlateCost, nonVegPerPlateCost, totalCateringCost };
}

export default function CateringMenuBuilder({ value, onChange, theme }) {
  const [courses, setCourses] = useState(CATERING_COURSES);
  const estimateRequest = useRef(0);
  const catering = value || {
    enabled: false,
    menuType: 'Pure Veg',
    vegPlates: 150,
    nonVegPlates: 100,
    selectedDishes: ['Paneer Tikka', 'Dal Makhani', 'Veg Dum Biryani', 'Gulab Jamun with Ice Cream'],
  };

  useEffect(() => {
    let active = true;
    cateringService.getMenu()
      .then((data) => {
        if (!active || !Array.isArray(data?.courses)) return;
        setCourses(data.courses);
      })
      .catch(() => { /* Keep the built-in menu available when the shared API is offline. */ });
    return () => { active = false; };
  }, []);

  const summary = useMemo(() => calculateCateringSummary(catering, courses), [catering, courses]);

  const update = (patch) => {
    const next = { ...catering, ...patch };
    const nextSummary = calculateCateringSummary(next, courses);
    onChange({ ...next, ...nextSummary });
    const requestId = ++estimateRequest.current;
    if (next.enabled) {
      cateringService.estimate(next)
        .then((estimate) => {
          if (requestId !== estimateRequest.current || !Number.isFinite(Number(estimate?.totalCateringCost))) return;
          onChange({ ...next, ...estimate });
        })
        .catch(() => { /* Keep the local estimator active when the shared API is offline. */ });
    }
  };

  const toggleDish = (dishName) => {
    const exists = (catering.selectedDishes || []).includes(dishName);
    const nextDishes = exists
      ? catering.selectedDishes.filter((d) => d !== dishName)
      : [...(catering.selectedDishes || []), dishName];
    update({ selectedDishes: nextDishes });
  };

  return (
    <div
      style={{
        marginTop: '1rem',
        padding: '1rem',
        borderRadius: '12px',
        border: `1px solid ${theme.cardBorder}`,
        backgroundColor: '#fffbf5',
      }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, cursor: 'pointer', color: theme.headingColor }}>
        <input
          type="checkbox"
          checked={!!catering.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
        />
        Add Custom Catering Menu (Veg &amp; Non-Veg Builder)
      </label>

      {catering.enabled && (
        <div style={{ marginTop: '0.85rem' }}>
          {/* Menu Type Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.85rem' }}>
            {[
              { id: 'Pure Veg', label: '🟢 Pure Veg Menu' },
              { id: 'Non-Veg + Veg Feast', label: '🔴 Non-Veg + Veg Feast' },
              { id: 'Split Plates', label: '🟢🔴 Separate Veg & Non-Veg Split' },
            ].map((mt) => (
              <button
                key={mt.id}
                type="button"
                onClick={() => update({ menuType: mt.id })}
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: '999px',
                  border: `1px solid ${catering.menuType === mt.id ? theme.accent : theme.cardBorder}`,
                  backgroundColor: catering.menuType === mt.id ? theme.accentSoft : '#fff',
                  color: catering.menuType === mt.id ? theme.accentText : theme.headingColor,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {mt.label}
              </button>
            ))}
          </div>

          {/* Plate Counts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.65rem', marginBottom: '0.85rem' }}>
            {(catering.menuType === 'Pure Veg' || catering.menuType === 'Split Plates') && (
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Veg Plates ({formatCurrency(summary.vegPerPlateCost)}/plate)
                </label>
                <input
                  type="number"
                  min="10"
                  value={catering.vegPlates}
                  onChange={(e) => update({ vegPlates: Math.max(0, Number(e.target.value)) })}
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
            )}
            {(catering.menuType === 'Non-Veg + Veg Feast' || catering.menuType === 'Split Plates') && (
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Non-Veg Plates ({formatCurrency(summary.nonVegPerPlateCost)}/plate)
                </label>
                <input
                  type="number"
                  min="10"
                  value={catering.nonVegPlates}
                  onChange={(e) => update({ nonVegPlates: Math.max(0, Number(e.target.value)) })}
                  style={{ width: '100%', padding: '0.45rem' }}
                />
              </div>
            )}
          </div>

          {/* Course-grouped Dish Checklist */}
          <div style={{ maxHeight: '240px', overflowY: 'auto', paddingRight: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {courses.map((group) => {
              const visibleItems = group.items.filter(
                (item) => catering.menuType !== 'Pure Veg' || item.type === 'veg'
              );
              return (
                <div key={group.course}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: theme.headingColor, marginBottom: '0.25rem' }}>
                    {group.course}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.3rem' }}>
                    {visibleItems.map((item) => {
                      const checked = (catering.selectedDishes || []).includes(item.name);
                      return (
                        <label
                          key={item.name}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '0.78rem',
                            padding: '0.25rem 0.45rem',
                            borderRadius: '6px',
                            backgroundColor: checked ? theme.accentSoft : '#fff',
                            border: '1px solid #e2e8f0',
                            cursor: 'pointer',
                          }}
                        >
                          <span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDish(item.name)}
                              style={{ marginRight: '0.35rem' }}
                            />
                            {item.type === 'veg' ? '🟢' : '🔴'} {item.name}
                          </span>
                          <span style={{ fontWeight: 600 }}>+{formatCurrency(item.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Catering Summary */}
          <div
            style={{
              marginTop: '0.85rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              border: `1px solid ${theme.cardBorder}`,
              fontSize: '0.84rem',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <span>
              <strong>{catering.selectedDishes?.length || 0} dishes</strong> selected
            </span>
            <strong style={{ color: theme.accentText }}>
              Total Catering: {formatCurrency(summary.totalCateringCost)}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}
