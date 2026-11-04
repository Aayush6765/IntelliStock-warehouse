
"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Plus,
    Search,
    Truck,
    X,
    LoaderCircle,
    Users,
} from "lucide-react";

type Supplier = {
    id: number;
    supplierCode: string;
    name: string;
    contactPerson: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    notes: string | null;
    isActive: boolean;
    createdAt: string;
};

const emptyForm = {
    supplierCode: "",
    name: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
};

export default function SuppliersPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadSuppliers = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/suppliers");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not load suppliers.");
            }

            setSuppliers(data.suppliers || []);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not load suppliers."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadSuppliers();
    }, [loadSuppliers]);

    const filteredSuppliers = suppliers.filter((supplier) =>
        [
            supplier.supplierCode,
            supplier.name,
            supplier.contactPerson || "",
            supplier.email || "",
            supplier.phone || "",
        ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    function updateField(field: keyof typeof emptyForm, value: string) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    async function saveSupplier(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await fetch("/api/suppliers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not save supplier.");
            }

            setSuppliers((current) => [data.supplier, ...current]);
            setForm(emptyForm);
            setShowForm(false);
            setSuccess("Supplier saved successfully.");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Could not save supplier."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="ops-page space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        PROCUREMENT
                    </p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                        Suppliers
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Manage supplier contacts and keep purchasing information organized.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        setSuccess("");
                        setShowForm(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                >
                    <Plus size={17} />
                    Add supplier
                </button>
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {success}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Total suppliers</p>
                        <Users size={20} className="text-blue-600" />
                    </div>
                    <p className="mt-3 text-3xl font-bold text-slate-900">
                        {suppliers.length}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        Registered supplier records
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Active suppliers</p>
                        <Truck size={20} className="text-emerald-600" />
                    </div>
                    <p className="mt-3 text-3xl font-bold text-slate-900">
                        {suppliers.filter((supplier) => supplier.isActive).length}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        Available for purchasing
                    </p>
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-semibold text-slate-900">Supplier directory</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Contact information and supplier codes
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                        <Search size={16} className="text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search suppliers..."
                            aria-label="Search suppliers"
                            className="w-full bg-transparent text-sm outline-none sm:w-52"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
                        <LoaderCircle size={18} className="animate-spin" />
                        Loading suppliers...
                    </div>
                ) : filteredSuppliers.length === 0 ? (
                    <div className="p-12 text-center">
                        <Truck size={34} className="mx-auto text-slate-300" />
                        <h3 className="mt-4 font-semibold text-slate-800">
                            {search ? "No matching suppliers" : "No suppliers yet"}
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                            {search
                                ? "Try a different search term."
                                : "Add your first supplier to start building your directory."}
                        </p>
                        {!search && (
                            <button
                                type="button"
                                onClick={() => setShowForm(true)}
                                className="mt-4 font-semibold text-blue-600 hover:text-blue-700"
                            >
                                + Add your first supplier
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4">Supplier</th>
                                    <th className="px-5 py-4">Contact person</th>
                                    <th className="px-5 py-4">Email</th>
                                    <th className="px-5 py-4">Phone</th>
                                    <th className="px-5 py-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredSuppliers.map((supplier) => (
                                    <tr key={supplier.id} className="hover:bg-slate-50">
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-slate-900">{supplier.name}</p>
                                            <p className="mt-1 text-xs text-slate-500">{supplier.supplierCode}</p>
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">{supplier.contactPerson || "—"}</td>
                                        <td className="px-5 py-4 text-slate-600">{supplier.email || "—"}</td>
                                        <td className="px-5 py-4 text-slate-600">{supplier.phone || "—"}</td>
                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${supplier.isActive
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-slate-100 text-slate-600"
                                                }`}>
                                                {supplier.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="supplier-form-title"
                        className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 p-5">
                            <div>
                                <h2 id="supplier-form-title" className="text-xl font-bold text-slate-900">
                                    Add supplier
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Fields marked * are required.
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label="Close form"
                                onClick={() => setShowForm(false)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={saveSupplier} className="space-y-4 p-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Supplier code *
                                    <input
                                        required
                                        maxLength={30}
                                        value={form.supplierCode}
                                        onChange={(event) => updateField("supplierCode", event.target.value)}
                                        placeholder="e.g. SUP-001"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Supplier name *
                                    <input
                                        required
                                        maxLength={150}
                                        value={form.name}
                                        onChange={(event) => updateField("name", event.target.value)}
                                        placeholder="Company or supplier name"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Contact person
                                    <input
                                        value={form.contactPerson}
                                        onChange={(event) => updateField("contactPerson", event.target.value)}
                                        placeholder="Full name"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Email
                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={(event) => updateField("email", event.target.value)}
                                        placeholder="supplier@example.com"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Phone
                                    <input
                                        type="tel"
                                        value={form.phone}
                                        onChange={(event) => updateField("phone", event.target.value)}
                                        placeholder="Contact number"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>

                                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                                    Address
                                    <input
                                        value={form.address}
                                        onChange={(event) => updateField("address", event.target.value)}
                                        placeholder="Business address"
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                    />
                                </label>
                            </div>

                            <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                                Notes
                                <textarea
                                    rows={3}
                                    value={form.notes}
                                    onChange={(event) => updateField("notes", event.target.value)}
                                    placeholder="Additional supplier information (optional)"
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
                                />
                            </label>

                            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    disabled={saving}
                                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {saving && <LoaderCircle size={16} className="animate-spin" />}
                                    {saving ? "Saving..." : "Save supplier"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
