import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, Users } from 'lucide-react';
import { AddCustomerDialog } from '../components/customers/AddCustomerDialog';
import { EditCustomerDialog } from '../components/customers/EditCustomerDialog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { Pagination } from '../components/ui/Pagination';
import { StatusPill } from '../components/ui/StatusPill';
import type { CallRecord, Customer } from '../types/domain';
import { filterCustomers } from '../utils/dataHelpers';
import {
  buildCustomersCsv,
  formatCount,
  formatShortDateTime,
  getInitials,
} from '../utils/formatters';

interface CustomersScreenProps {
  customers: Customer[];
  calls: CallRecord[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onAddCustomer: (customer: Omit<Customer, 'id' | 'lastContact' | 'notes'>) => void;
  onUpdateCustomer: (updated: Customer) => void;
  onDeleteCustomer: (customerId: string) => void;
  onBulkDeleteCustomers: (customerIds: string[]) => void;
  onSelectCustomer: (customerId: string) => void;
  onCallCustomer: (customerId: string) => void;
  onNotify: (tone: 'success' | 'info' | 'warn' | 'danger', message: string) => void;
}

const PAGE_SIZE = 10;

const STATUS_LABELS: Record<Customer['status'], string> = {
  vip: 'VIP',
  active: 'Active',
  lead: 'Lead',
  inactive: 'Inactive',
};

export function CustomersScreen({
  customers,
  calls,
  searchQuery,
  onSearchChange,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onBulkDeleteCustomers,
  onSelectCustomer,
  onCallCustomer,
  onNotify,
}: CustomersScreenProps) {
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'calls'>('recent');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 180);
    return () => clearTimeout(timer);
  }, []);

  const cities = useMemo(
    () => Array.from(new Set(customers.map((c) => c.city).filter(Boolean))).sort(),
    [customers]
  );

  const callCountsByCustomer = useMemo(() => {
    return calls.reduce<Record<string, number>>((acc, c) => {
      if (c.customerId) acc[c.customerId] = (acc[c.customerId] || 0) + 1;
      return acc;
    }, {});
  }, [calls]);

  const filtered = useMemo(
    () =>
      filterCustomers(customers, calls, {
        search: searchQuery,
        city: cityFilter,
        status: statusFilter,
        sortBy,
      }),
    [customers, calls, searchQuery, cityFilter, statusFilter, sortBy]
  );

  useEffect(() => {
    setPage(1);
  }, [searchQuery, cityFilter, statusFilter, sortBy]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const toggleAllVisible = () => {
    const allSelected =
      paginated.length > 0 && paginated.every((c) => selectedIds.has(c.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        paginated.forEach((c) => next.delete(c.id));
      } else {
        paginated.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkExport = () => {
    const selectedRows = customers.filter((c) => selectedIds.has(c.id));
    if (selectedRows.length === 0) return;
    const csv = buildCustomersCsv(selectedRows, callCountsByCustomer);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grownest-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${selectedRows.length} selected customers.`);
  };

  const handleBulkDelete = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    onBulkDeleteCustomers(ids);
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Customers</h1>
          <p className="mt-1 text-[13px] text-muted">
            Directory of accounts, contacts, call frequency, and relationship notes.
          </p>
        </div>

        <Button
          onClick={() => setAddOpen(true)}
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          Add customer
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search
              className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search customers by name, phone, or company…"
              aria-label="Filter customers"
              className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="all">All cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="all">All statuses</option>
              <option value="vip">VIP</option>
              <option value="active">Active</option>
              <option value="lead">Lead</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort customers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'name' | 'calls')}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="recent">Recent contact</option>
              <option value="name">Name (A–Z)</option>
              <option value="calls">Most calls</option>
            </select>
          </div>

          <div className="md:col-span-1 text-xs text-muted md:text-right tabular-nums">
            {formatCount(filtered.length)} results
          </div>
        </div>
      </Card>

      {/* Bulk Selection Action Bar */}
      {selectedIds.size > 0 && (
        <Card className="bg-brand-50 border-brand-200 flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="text-xs font-semibold text-brand-900 tabular-nums">
            {selectedIds.size} customer{selectedIds.size > 1 ? 's' : ''} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleBulkExport}
              icon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Export CSV
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleBulkDelete}
              icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Delete selected
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </Button>
          </div>
        </Card>
      )}

      {/* Table / Mobile Cards */}
      <Card>
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No customers yet"
            description="No customer records match your current search or filter."
            action={
              <Button
                size="sm"
                onClick={() => {
                  if (searchQuery || cityFilter !== 'all' || statusFilter !== 'all') {
                    onSearchChange('');
                    setCityFilter('all');
                    setStatusFilter('all');
                  } else {
                    setAddOpen(true);
                  }
                }}
              >
                {searchQuery || cityFilter !== 'all' || statusFilter !== 'all'
                  ? 'Clear filters'
                  : 'Add customer'}
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <th className="pb-3 px-3 w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all customers on page"
                        checked={
                          paginated.length > 0 &&
                          paginated.every((c) => selectedIds.has(c.id))
                        }
                        onChange={toggleAllVisible}
                        className="h-4 w-4 rounded accent-brand-600 cursor-pointer"
                      />
                    </th>
                    <th className="pb-3 px-3">Customer</th>
                    <th className="pb-3 px-3">Phone</th>
                    <th className="pb-3 px-3">Company</th>
                    <th className="pb-3 px-3">City</th>
                    <th className="pb-3 px-3">Total calls</th>
                    <th className="pb-3 px-3">Last contact</th>
                    <th className="pb-3 px-3">Status</th>
                    <th className="pb-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px]">
                  {paginated.map((customer) => {
                    const totalCalls = callCountsByCustomer[customer.id] || 0;
                    return (
                      <tr
                        key={customer.id}
                        onClick={() => onSelectCustomer(customer.id)}
                        className="hover:bg-brand-50/40 transition-colors cursor-pointer"
                      >
                        <td
                          className="py-3.5 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${customer.name}`}
                            checked={selectedIds.has(customer.id)}
                            onChange={() => toggleOne(customer.id)}
                            className="h-4 w-4 rounded accent-brand-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="h-9 w-9 rounded-full bg-brand-100 text-brand-800 text-xs font-bold flex items-center justify-center shrink-0"
                              aria-hidden="true"
                            >
                              {getInitials(customer.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-heading truncate">
                                {customer.name}
                              </p>
                              <p className="text-xs text-muted truncate">
                                {customer.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-body tabular-nums whitespace-nowrap">
                          {customer.phone}
                        </td>
                        <td className="py-3.5 px-3 text-body">{customer.company}</td>
                        <td className="py-3.5 px-3 text-body">{customer.city}</td>
                        <td className="py-3.5 px-3 font-mono text-heading tabular-nums">
                          {formatCount(totalCalls)}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-muted tabular-nums whitespace-nowrap">
                          {formatShortDateTime(customer.lastContact)}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusPill label={STATUS_LABELS[customer.status]} />
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <DropdownMenu
                            ariaLabel={`Actions for ${customer.name}`}
                            actions={[
                              {
                                label: 'View',
                                onClick: () => onSelectCustomer(customer.id),
                              },
                              {
                                label: 'Call now',
                                onClick: () => onCallCustomer(customer.id),
                              },
                              {
                                label: 'Edit',
                                onClick: () => setEditingCustomer(customer),
                              },
                              {
                                label: 'Delete',
                                tone: 'danger',
                                onClick: () => onDeleteCustomer(customer.id),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {paginated.map((customer) => {
                const totalCalls = callCountsByCustomer[customer.id] || 0;
                return (
                  <div
                    key={customer.id}
                    onClick={() => onSelectCustomer(customer.id)}
                    className="p-4 bg-card border border-border rounded-[14px] hover:bg-brand-50/40 transition-colors cursor-pointer space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-9 w-9 rounded-full bg-brand-100 text-brand-800 text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(customer.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-heading truncate">
                            {customer.name}
                          </p>
                          <p className="text-xs text-muted truncate">{customer.company}</p>
                        </div>
                      </div>
                      <StatusPill label={STATUS_LABELS[customer.status]} />
                    </div>

                    <dl className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
                      <div>
                        <dt className="text-muted">Phone</dt>
                        <dd className="font-mono text-heading tabular-nums mt-0.5">
                          {customer.phone}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">City</dt>
                        <dd className="text-body mt-0.5">{customer.city}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Total calls</dt>
                        <dd className="font-mono text-heading tabular-nums mt-0.5">
                          {formatCount(totalCalls)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted">Last contact</dt>
                        <dd className="text-body tabular-nums mt-0.5">
                          {formatShortDateTime(customer.lastContact)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                );
              })}
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <AddCustomerDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={onAddCustomer}
      />

      <EditCustomerDialog
        customer={editingCustomer}
        onClose={() => setEditingCustomer(null)}
        onSave={onUpdateCustomer}
      />
    </div>
  );
}
