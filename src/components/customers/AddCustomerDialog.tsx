import React, { useEffect, useState } from 'react';
import type { Customer } from '../../types/domain';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

interface AddCustomerDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (customer: Omit<Customer, 'id' | 'lastContact' | 'notes'>) => void;
}

export function AddCustomerDialog({ open, onClose, onSave }: AddCustomerDialogProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setName('');
      setPhone('');
      setEmail('');
      setCompany('');
      setCity('');
      setErrors({});
      setSaving(false);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Full name is required.';
    if (!phone.trim() || phone.replace(/\D/g, '').length < 8) {
      nextErrors.phone = 'Enter a valid phone number.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!company.trim()) nextErrors.company = 'Company is required.';
    if (!city.trim()) nextErrors.city = 'City is required.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setTimeout(() => {
      onSave({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        company: company.trim(),
        city: city.trim(),
        status: 'lead',
      });
      setSaving(false);
      onClose();
    }, 250);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add customer"
      subtitle="Create a new contact in your GrowNest CRM directory"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="add-cust-name" className="block text-xs font-semibold text-heading mb-1.5">
            Name
          </label>
          <input
            id="add-cust-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Priya Sharma"
            className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          {errors.name && <p className="mt-1 text-xs text-status-danger">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="add-cust-phone" className="block text-xs font-semibold text-heading mb-1.5">
              Phone
            </label>
            <input
              id="add-cust-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98401 44210"
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            {errors.phone && <p className="mt-1 text-xs text-status-danger">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="add-cust-email" className="block text-xs font-semibold text-heading mb-1.5">
              Email
            </label>
            <input
              id="add-cust-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@company.in"
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            {errors.email && <p className="mt-1 text-xs text-status-danger">{errors.email}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="add-cust-company" className="block text-xs font-semibold text-heading mb-1.5">
              Company
            </label>
            <input
              id="add-cust-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="GreenLeaf Retail"
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            {errors.company && <p className="mt-1 text-xs text-status-danger">{errors.company}</p>}
          </div>

          <div>
            <label htmlFor="add-cust-city" className="block text-xs font-semibold text-heading mb-1.5">
              City
            </label>
            <input
              id="add-cust-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Chennai"
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            {errors.city && <p className="mt-1 text-xs text-status-danger">{errors.city}</p>}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-border">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" loading={saving} className="w-full sm:w-auto">
            Save customer
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
