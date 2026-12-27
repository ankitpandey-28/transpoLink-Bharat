import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import CityList from '../components/CityList';
import FormField from '../components/FormField';
import { useUser } from '../context/UserContext';
import { goodsAPI, trucksAPI, getErrorMessage } from '../utils/api';
import { CARGO_TYPES, VEHICLE_TYPES, canChange, parseLocation, placeLabel, today, vehicleLabel } from '../utils/format';

const number = (value) => (value == null ? '' : String(value));

const toForm = (isTruck, listing) => (isTruck ? {
  vehicleModel: listing.vehicleModel,
  vehicleType: listing.vehicleType,
  vehicleNumber: listing.vehicleNumber,
  capacity: number(listing.capacity.weight),
  from: placeLabel(listing.currentLocation),
  to: placeLabel(listing.destinationLocation),
  availableFrom: listing.availableFrom,
  pricePerKm: number(listing.pricePerKm),
  refrigerated: listing.features.refrigerated,
  contactName: listing.driverContact?.name || '',
  contactPhone: listing.driverContact?.phone || '',
  alternatePhone: listing.driverContact?.alternatePhone || '',
  notes: listing.notes || ''
} : {
  cargoType: listing.cargoType,
  description: listing.description,
  weight: number(listing.weight),
  from: placeLabel(listing.pickupLocation),
  to: placeLabel(listing.deliveryLocation),
  pickupDate: listing.pickupDate,
  deliveryDate: listing.deliveryDate || '',
  estimatedPrice: number(listing.estimatedPrice),
  requiresRefrigeration: listing.requiresRefrigeration,
  fragile: listing.fragile,
  requiresInsurance: listing.requiresInsurance,
  contactName: listing.contactPerson?.name || '',
  contactPhone: listing.contactPerson?.phone || '',
  notes: listing.notes || ''
});

// Keep the saved address and pincode when the place was not changed
const place = (text, saved) => {
  if (text === placeLabel(saved)) return saved;
  return text.trim() ? parseLocation(text) : null;
};

const toRequest = (isTruck, form, listing) => (isTruck ? {
  vehicleModel: form.vehicleModel,
  vehicleType: form.vehicleType,
  vehicleNumber: form.vehicleNumber,
  capacity: { ...listing.capacity, weight: Number(form.capacity) },
  currentLocation: place(form.from, listing.currentLocation),
  destinationLocation: place(form.to, listing.destinationLocation),
  availableFrom: form.availableFrom,
  pricePerKm: Number(form.pricePerKm),
  features: { ...listing.features, refrigerated: form.refrigerated },
  driverContact: { name: form.contactName, phone: form.contactPhone, alternatePhone: form.alternatePhone },
  notes: form.notes
} : {
  cargoType: form.cargoType,
  description: form.description,
  weight: Number(form.weight),
  pickupLocation: place(form.from, listing.pickupLocation),
  deliveryLocation: place(form.to, listing.deliveryLocation),
  pickupDate: form.pickupDate,
  deliveryDate: form.deliveryDate || null,
  estimatedPrice: form.estimatedPrice ? Number(form.estimatedPrice) : null,
  requiresRefrigeration: form.requiresRefrigeration,
  fragile: form.fragile,
  requiresInsurance: form.requiresInsurance,
  contactPerson: { name: form.contactName, phone: form.contactPhone },
  notes: form.notes
});

/** Edit one of the signed-in user's own trucks or goods. `kind` is "truck" or "goods". */
const EditListing = ({ kind }) => {
  const isTruck = kind === 'truck';
  const listingsAPI = isTruck ? trucksAPI : goodsAPI;
  const { id } = useParams();
  const { user, t } = useUser();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [form, setForm] = useState(null);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    listingsAPI.getById(id)
      .then(({ data }) => {
        if (!current) return;
        if (data.postedBy._id !== user._id) setProblem('notYourListing');
        else if (!canChange(data)) setProblem('listingLocked');
        else {
          setListing(data);
          setForm(toForm(isTruck, data));
        }
      })
      .catch(() => current && setProblem('listingNotFound'));
    return () => { current = false; };
  }, [id, isTruck, listingsAPI, user._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await listingsAPI.update(id, toRequest(isTruck, form, listing));
      toast.success(t('listingSaved'));
      navigate('/my-listings');
    } catch (error) {
      toast.error(getErrorMessage(error, t('saveFailed')));
      setSaving(false);
    }
  };

  const field = (name, label, props = {}) => (
    <FormField
      id={name}
      label={t(label)}
      value={form[name]}
      onChange={(value) => setForm((previous) => ({ ...previous, [name]: value }))}
      {...props}
    />
  );
  // A date that has already passed may stay as it is
  const earliest = (saved) => [today(), saved].sort()[0];
  const required = true;
  const wide = 'md:col-span-2';

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link to="/my-listings" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('myListings')}
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{t(isTruck ? 'editTruck' : 'editGoods')}</h1>

        {problem && <p role="alert" className="bg-white rounded-lg shadow p-6 text-gray-700">{t(problem)}</p>}
        {!problem && !form && <p className="text-gray-600">{t('loading')}</p>}

        {form && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-5 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <CityList />
            {isTruck ? (
              <>
                {field('vehicleModel', 'truckTitle', { required, maxLength: 200, className: wide })}
                {field('vehicleType', 'truckType', {
                  options: VEHICLE_TYPES.map((type) => ({ value: type, label: vehicleLabel(t, type) }))
                })}
                {field('vehicleNumber', 'truckRegistration', { required, maxLength: 20 })}
                {field('capacity', 'capacityInKg', { type: 'number', required, min: 1, step: 'any' })}
                {field('pricePerKm', 'pricePerKm', { type: 'number', required, min: 1, step: 'any' })}
                {field('from', 'fromLocation', { required, list: 'cities', help: t('cityHelp') })}
                {field('to', 'toLocation', { list: 'cities', help: t('cityHelp') })}
                {field('availableFrom', 'availableFrom', { type: 'date', required, min: earliest(listing.availableFrom) })}
                {field('refrigerated', 'refrigerationNeeded', { type: 'checkbox' })}
                {field('contactName', 'driverName', { required, maxLength: 100, className: wide })}
                {field('contactPhone', 'contactNumber', { type: 'tel', required, maxLength: 20 })}
                {field('alternatePhone', 'alternateContact', { type: 'tel', maxLength: 20 })}
              </>
            ) : (
              <>
                {field('description', 'description', { required, rows: 4, maxLength: 500, className: wide })}
                {field('cargoType', 'cargoType', { options: CARGO_TYPES.map((type) => ({ value: type, label: t(type) })) })}
                {field('weight', 'weightInKg', { type: 'number', required, min: 1, step: 'any' })}
                {field('from', 'pickupLocation', { required, list: 'cities', help: t('cityHelp') })}
                {field('to', 'deliveryLocation', { required, list: 'cities', help: t('cityHelp') })}
                {field('pickupDate', 'pickupDate', { type: 'date', required, min: earliest(listing.pickupDate) })}
                {field('deliveryDate', 'deliveryDate', { type: 'date', min: form.pickupDate })}
                {field('estimatedPrice', 'budgetRange', { type: 'number', min: 1, step: 'any' })}
                <div className="space-y-3 self-end">
                  {field('requiresRefrigeration', 'refrigerationNeeded', { type: 'checkbox' })}
                  {field('fragile', 'fragile', { type: 'checkbox' })}
                  {field('requiresInsurance', 'insuranceNeeded', { type: 'checkbox' })}
                </div>
                {field('contactName', 'contactName', { required, maxLength: 100 })}
                {field('contactPhone', 'phoneNumber', { type: 'tel', required, maxLength: 20 })}
              </>
            )}
            {field('notes', 'additionalNotes', { rows: 5, maxLength: 500, className: wide })}

            <div className={`${wide} flex flex-col-reverse sm:flex-row sm:justify-end gap-3`}>
              <Link to="/my-listings" className="px-6 py-3 border border-gray-300 rounded-lg text-center text-gray-700 hover:bg-gray-50">
                {t('cancel')}
              </Link>
              <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
                {t(saving ? 'saving' : 'saveChanges')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EditListing;
