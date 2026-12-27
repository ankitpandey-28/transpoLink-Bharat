import React, { useEffect, useState } from 'react';
import { Package, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import FormField from '../components/FormField';
import { useUser } from '../context/UserContext';
import { authAPI, usersAPI, getErrorMessage } from '../utils/api';
import { VEHICLE_TYPES, formatDate, vehicleLabel } from '../utils/format';

const toForm = (account) => ({
  name: account.name,
  phone: account.phone || '',
  companyName: account.companyName || '',
  gstNumber: account.gstNumber || '',
  licenseNumber: account.licenseNumber || '',
  vehicleType: account.vehicleType || 'truck',
  address: account.address?.address || '',
  city: account.address?.city || '',
  state: account.address?.state || '',
  pincode: account.address?.pincode || ''
});

const Profile = () => {
  const { user, updateUser, userType, language, t } = useUser();
  const isDriver = userType === 'truck_driver';
  const [account, setAccount] = useState(null);
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    authAPI.getMe()
      .then(({ data }) => {
        if (!current) return;
        setAccount(data);
        setForm(toForm(data));
      })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await usersAPI.update(account._id, {
        name: form.name,
        phone: form.phone,
        ...(isDriver
          ? { licenseNumber: form.licenseNumber, vehicleType: form.vehicleType }
          : { companyName: form.companyName, gstNumber: form.gstNumber.trim() || null }),
        address: form.city.trim()
          ? { address: form.address, city: form.city, state: form.state.trim() || null, pincode: form.pincode }
          : null
      });
      setAccount(data);
      setForm(toForm(data));
      updateUser({ ...user, ...data });
      toast.success(t('profileSaved'));
    } catch (error) {
      toast.error(getErrorMessage(error, t('saveFailed')));
    } finally {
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
  const required = true;
  const wide = 'md:col-span-2';
  const hasAddress = form && Boolean((form.address + form.state + form.pincode).trim());

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('myProfile')}</h1>
        <p className="text-gray-600 mb-6">{t('myProfileDescription')}</p>

        {failed && <p role="alert" className="bg-white rounded-lg shadow p-6 text-gray-700">{t('loadProfileFailed')}</p>}
        {!failed && !form && <p className="text-gray-600">{t('loading')}</p>}

        {form && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-5 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`${wide} flex items-center gap-4 pb-6 border-b`}>
              <div className="w-14 h-14 flex-shrink-0 rounded-full bg-primary-green text-white flex items-center justify-center">
                {isDriver ? <Truck className="w-7 h-7" /> : <Package className="w-7 h-7" />}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 break-words">{account.name}</p>
                <p className="text-sm text-gray-600">{t(isDriver ? 'truckDriver' : 'businessOwner')}</p>
                <p className="text-sm text-gray-500">{t('memberSince', { date: formatDate(account.createdAt, language) })}</p>
              </div>
            </div>

            {field('name', 'fullName', { required, maxLength: 100, autoComplete: 'name' })}
            {field('phone', 'phoneNumber', { type: 'tel', required, autoComplete: 'tel' })}
            <FormField id="email" label={t('emailAddress')} value={account.email} onChange={() => {}} readOnly help={t('emailFixed')} className={wide} />
            {isDriver ? (
              <>
                {field('licenseNumber', 'licenseNumber', { required, maxLength: 200 })}
                {field('vehicleType', 'truckType', {
                  options: VEHICLE_TYPES.map((type) => ({ value: type, label: vehicleLabel(t, type) }))
                })}
              </>
            ) : (
              <>
                {field('companyName', 'companyName', { required, maxLength: 200 })}
                {field('gstNumber', 'gstNumber', { maxLength: 200 })}
              </>
            )}
            {field('address', 'addressOptional', { maxLength: 500, className: wide, autoComplete: 'street-address' })}
            {field('city', 'city', { required: hasAddress, maxLength: 200 })}
            {field('state', 'state', { maxLength: 200 })}
            {field('pincode', 'pincode', { maxLength: 10, inputMode: 'numeric' })}

            <div className={`${wide} sm:text-right`}>
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto disabled:opacity-50">
                {t(saving ? 'saving' : 'saveChanges')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;
