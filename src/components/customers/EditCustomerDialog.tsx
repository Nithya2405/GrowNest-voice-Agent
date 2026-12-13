import React, { useEffect, useState } from 'react';
import type { Customer } from '../../types/domain';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

interface EditCustomerDialogProps {
  customer: Customer | null;
  onClose: () => void;
  onSave: (updated: Customer) => void;
}

export function EditCustomerDialog({
  customer,
  onClose,
  onSave,
}: EditCustomerDialogProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<Customer['status']>('active');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone(customer.phone);
      setEmail(customer.email);
      setCompany(customer.company);
      setCity(customer.city);
      setStatus(customer.status);
    }
  }, [customer]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !name.trim() || !phone.trim()) return;
    setSaving(true);
    setTimeout(() => {
      onSave({
        ...customer,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        company: company.trim(),
        city: city.trim(),
        status,
      });
      setSaving(false);
      onClose();
    }, 200);
  };

  return (
    <Dialog
      open={customer !== null}
      onClose={onClose}
      title="Edit customer"
      subtitle={customer ? customer.email : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="edit-cust-name" className="block text-xs font-semibold text-heading mb-1.5">
            Name
          </label>
          <input
            id="edit-cust-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-cust-phone" className="block text-xs font-semibold text-heading mb-1.5">
              Phone
            </label>
            <input
              id="edit-cust-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div>
            <label htmlFor="edit-cust-status" className="block text-xs font-semibold text-heading mb-1.5">
              Status
            </label>
            <select
              id="edit-cust-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Customer['status'])}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="vip">VIP</option>
              <option value="active">Active</option>
              <option value="lead">Lead</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-cust-company" className="block text-xs font-semibold text-heading mb-1.5">
              Company
            </label>
            <input
              id="edit-cust-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div>
            <label htmlFor="edit-cust-city" className="block text-xs font-semibold text-heading mb-1.5">
              City
            </label>
            <input
              id="edit-cust-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-border">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" loading={saving} className="w-full sm:w-auto">
            Save changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
