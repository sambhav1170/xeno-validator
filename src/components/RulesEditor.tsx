import React, { useState } from 'react';
import type { PhoneRule, ValidationSettings } from '../types';
import { Plus, Trash2, ShieldAlert, Calendar, CreditCard, Percent } from 'lucide-react';

interface RulesEditorProps {
  settings: ValidationSettings;
  setSettings: React.Dispatch<React.SetStateAction<ValidationSettings>>;
}

export default function RulesEditor({ settings, setSettings }: RulesEditorProps) {
  // Local state for new phone rule form
  const [newRule, setNewRule] = useState<Omit<PhoneRule, 'id'>>({
    countryName: '',
    countryCode: '',
    dialCode: '',
    digitLength: 10,
    regex: ''
  });

  const [paymentInput, setPaymentInput] = useState('');

  // Handle phone rule add
  const handleAddPhoneRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.countryName || !newRule.dialCode || !newRule.countryCode) return;

    const id = newRule.countryCode.toLowerCase().trim();
    const formattedDial = newRule.dialCode.startsWith('+') ? newRule.dialCode.trim() : `+${newRule.dialCode.trim()}`;

    const ruleToAdd: PhoneRule = {
      ...newRule,
      dialCode: formattedDial,
      id
    };

    setSettings(prev => ({
      ...prev,
      phoneRules: [...prev.phoneRules.filter(r => r.id !== id), ruleToAdd]
    }));

    // Reset form
    setNewRule({
      countryName: '',
      countryCode: '',
      dialCode: '',
      digitLength: 10,
      regex: ''
    });
  };

  // Delete phone rule
  const handleDeletePhoneRule = (id: string) => {
    setSettings(prev => ({
      ...prev,
      phoneRules: prev.phoneRules.filter(r => r.id !== id)
    }));
  };

  // Manage payment methods
  const handleAddPayment = () => {
    const trimmed = paymentInput.trim();
    if (!trimmed) return;
    if (settings.allowedPaymentMethods.some(p => p.toLowerCase() === trimmed.toLowerCase())) return;

    setSettings(prev => ({
      ...prev,
      allowedPaymentMethods: [...prev.allowedPaymentMethods, trimmed]
    }));
    setPaymentInput('');
  };

  const handleDeletePayment = (method: string) => {
    setSettings(prev => ({
      ...prev,
      allowedPaymentMethods: prev.allowedPaymentMethods.filter(p => p !== method)
    }));
  };

  return (
    <div className="rules-editor">
      <header className="page-header">
        <h1 className="page-title">Validation Engine Rules</h1>
        <p className="page-description">Configure the validation parameters that govern country phone numbers, formatting schemas, transaction rules, and tolerances.</p>
      </header>

      <div className="rules-grid">
        {/* Section 1: Phone Rules */}
        <section className="rules-card glass-panel card-phone-rules">
          <div className="card-header-icon">
            <ShieldAlert className="section-icon text-accent" />
            <h2>Country Phone Validation Rules</h2>
          </div>
          
          <form className="add-rule-form" onSubmit={handleAddPhoneRule}>
            <div className="form-group row-fields">
              <input
                type="text"
                placeholder="Singapore"
                value={newRule.countryName}
                onChange={e => setNewRule(prev => ({ ...prev, countryName: e.target.value }))}
                required
              />
              <input
                type="text"
                placeholder="SG"
                maxLength={3}
                value={newRule.countryCode}
                onChange={e => setNewRule(prev => ({ ...prev, countryCode: e.target.value.toUpperCase() }))}
                required
              />
              <input
                type="text"
                placeholder="+65"
                value={newRule.dialCode}
                onChange={e => setNewRule(prev => ({ ...prev, dialCode: e.target.value }))}
                required
              />
              <input
                type="number"
                placeholder="8"
                min={4}
                max={15}
                value={newRule.digitLength}
                onChange={e => setNewRule(prev => ({ ...prev, digitLength: parseInt(e.target.value, 10) }))}
                required
              />
            </div>
            
            <div className="form-group regex-field">
              <input
                type="text"
                placeholder="Regex validation pattern (e.g. ^[89]\d{7}$)"
                value={newRule.regex}
                onChange={e => setNewRule(prev => ({ ...prev, regex: e.target.value }))}
              />
              <button type="submit" className="btn btn-primary btn-sm flex-center">
                <Plus size={16} /> Add Rule
              </button>
            </div>
          </form>

          <div className="rules-table-container">
            <table className="rules-table">
              <thead>
                <tr>
                  <th>Country</th>
                  <th>ISO</th>
                  <th>Dial Code</th>
                  <th>Digit Length</th>
                  <th>Regex Pattern</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {settings.phoneRules.map(rule => (
                  <tr key={rule.id}>
                    <td className="font-semibold">{rule.countryName}</td>
                    <td><span className="badge-code">{rule.countryCode}</span></td>
                    <td className="text-secondary">{rule.dialCode}</td>
                    <td>{rule.digitLength}</td>
                    <td className="text-code font-mono max-w-xs truncate" title={rule.regex}>
                      {rule.regex || 'None'}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDeletePhoneRule(rule.id)}
                        className="btn-icon btn-delete"
                        title="Delete Rule"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: DateTime Settings */}
        <section className="rules-card glass-panel card-datetime-rules">
          <div className="card-header-icon">
            <Calendar className="section-icon text-purple" />
            <h2>Date & Time Format Checkers</h2>
          </div>

          <div className="form-rows">
            <div className="form-row">
              <label>Expected Date Format</label>
              <select
                value={settings.dateFormat}
                onChange={e => setSettings(prev => ({ ...prev, dateFormat: e.target.value }))}
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (e.g., 2026-06-15)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (e.g., 15/06/2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (e.g., 06/15/2026)</option>
              </select>
            </div>

            <div className="form-row">
              <label>Expected Time Format</label>
              <select
                value={settings.timeFormat}
                onChange={e => setSettings(prev => ({ ...prev, timeFormat: e.target.value }))}
              >
                <option value="HH:mm:ss">HH:mm:ss (24hr, e.g., 14:30:00)</option>
                <option value="HH:mm">HH:mm (24hr, e.g., 14:30)</option>
                <option value="hh:mm A">hh:mm A (12hr, e.g., 02:30 PM)</option>
                <option value="hh:mm:ss A">hh:mm:ss A (12hr, e.g., 02:30:00 PM)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section 3: Allowed Payment Methods */}
        <section className="rules-card glass-panel card-payment-rules">
          <div className="card-header-icon">
            <CreditCard className="section-icon text-blue" />
            <h2>Allowed Payment Schemes</h2>
          </div>

          <div className="payment-input-group">
            <input
              type="text"
              placeholder="Add payment method (e.g., Apple Pay)"
              value={paymentInput}
              onChange={e => setPaymentInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddPayment()}
            />
            <button type="button" onClick={handleAddPayment} className="btn btn-secondary">
              Add
            </button>
          </div>

          <div className="payment-tags">
            {settings.allowedPaymentMethods.map(method => (
              <span key={method} className="payment-tag">
                {method}
                <button
                  type="button"
                  onClick={() => handleDeletePayment(method)}
                  className="tag-delete-btn"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
          <p className="hint-text mt-3">Note: Cash transaction type bypasses Transaction ID checks. All other payment schemes require an associated ID.</p>
        </section>

        {/* Section 4: Price Delta Check */}
        <section className="rules-card glass-panel card-integrity-rules">
          <div className="card-header-icon">
            <Percent className="section-icon text-green" />
            <h2>Financial Variance Tolerance</h2>
          </div>

          <div className="form-row">
            <label>Price Discrepancy Margin ($)</label>
            <div className="input-with-suffix">
              <input
                type="number"
                step="0.01"
                min="0"
                value={settings.priceDeltaLimit}
                onChange={e => setSettings(prev => ({ ...prev, priceDeltaLimit: parseFloat(e.target.value) || 0 }))}
              />
              <span className="input-suffix">USD / Base</span>
            </div>
            <p className="hint-text mt-2">
              Validates that:
              <br />
              <code className="bg-dark font-mono px-1 rounded text-green">
                Math.abs((Qty * UnitPrice + Tax) - TotalAmount) &le; Margin
              </code>
              <br />
              If the difference exceeds this margin, the transaction is marked as a financial calculation mismatch.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
