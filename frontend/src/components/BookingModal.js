import React, { useEffect, useState } from 'react';
import { X, Truck, Package, MapPin, Calendar, IndianRupee, Phone, User } from 'lucide-react';
import { bookingsAPI, getErrorMessage } from '../utils/api';
import { useUser } from '../context/UserContext';
import { formatNumber, placeLabel, today, vehicleLabel } from '../utils/format';
import toast from 'react-hot-toast';

const BookingModal = ({ isOpen, onClose, item, bookingType, user }) => {
  const { t } = useUser();
  const [formData, setFormData] = useState({
    pickupDate: '',
    deliveryDate: '',
    agreedPrice: '',
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!isOpen) return null;

  const isTruck = bookingType === 'truck-booking';
  const from = item.currentLocation?.city;
  const to = item.destinationLocation?.city;
  const title = isTruck
    ? `${t(to ? 'routeFromTo' : 'routeFrom', { vehicle: vehicleLabel(t, item.vehicleType), from, to })} - ${item.vehicleNumber}`
    : `${t(item.cargoType)} - ${formatNumber(item.weight)} ${t('kg')}`;
  // A truck cannot be collected from before it is free
  const earliestPickup = [today(), isTruck ? item.availableFrom : ''].sort().pop();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate required fields
      if (!formData.pickupDate) {
        toast.error(t('selectPickupDate'));
        setIsSubmitting(false);
        return;
      }

      if (!formData.agreedPrice || parseFloat(formData.agreedPrice) <= 0) {
        toast.error(t('enterValidPrice'));
        setIsSubmitting(false);
        return;
      }

      if (!formData.contactName || !formData.contactPhone) {
        toast.error(t('enterContactDetails'));
        setIsSubmitting(false);
        return;
      }

      const bookingData = {
        bookingType,
        [bookingType === 'truck-booking' ? 'truck' : 'goods']: item._id,
        pickupLocation: bookingType === 'goods-booking' ? item.pickupLocation : item.currentLocation,
        deliveryLocation: bookingType === 'goods-booking' ? item.deliveryLocation : item.destinationLocation || null,
        pickupDate: formData.pickupDate,
        deliveryDate: formData.deliveryDate || undefined,
        agreedPrice: parseFloat(formData.agreedPrice),
        contactDetails: {
          name: formData.contactName,
          phone: formData.contactPhone
        },
        notes: formData.notes
      };

      const response = await bookingsAPI.create(bookingData);

      if (response.success) {
        toast.success(t('bookingSent'));
        onClose();
        // Reset form
        setFormData({
          pickupDate: '',
          deliveryDate: '',
          agreedPrice: '',
          contactName: user?.name || '',
          contactPhone: user?.phone || '',
          notes: ''
        });
      }
    } catch (error) {
      console.error('Booking error:', error);
      toast.error(getErrorMessage(error, t('bookingFailed')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div 
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        ></div>

        {/* Modal panel */}
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          {/* Header */}
          <div className="bg-primary-green px-6 py-4 flex justify-between items-center">
            <h3 className="text-xl font-semibold text-white flex items-center gap-2">
              {isTruck ? (
                <><Truck className="w-5 h-5" /> {t('bookTruck')}</>
              ) : (
                <><Package className="w-5 h-5" /> {t('bookGoods')}</>
              )}
            </h3>
            <button
              onClick={onClose}
              aria-label={t('close')}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="px-6 py-4">
            {/* Item Details */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border-l-4 border-primary-green">
              <h4 className="font-semibold text-gray-900 mb-3">
                {title}
              </h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {isTruck
                      ? [placeLabel(item.currentLocation), placeLabel(item.destinationLocation)].filter(Boolean).join(' → ')
                      : `${placeLabel(item.pickupLocation)} → ${placeLabel(item.deliveryLocation)}`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 flex-shrink-0" />
                  <span>{t('owner')}: {item.postedBy?.name || item.postedBy?.companyName}</span>
                </div>
                {isTruck && item.capacity?.weight && (
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 flex-shrink-0" />
                    <span>{t('capacityLabel')}: {formatNumber(item.capacity.weight)} {t('kg')}</span>
                  </div>
                )}
                {isTruck && item.pricePerKm && (
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 flex-shrink-0" />
                    <span>{t('rate')}: ₹{item.pricePerKm}{t('perKm')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Pickup Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  {t('pickupDate')} *
                </label>
                <input
                  type="date"
                  value={formData.pickupDate}
                  onChange={(e) => handleChange('pickupDate', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                  required
                  min={earliestPickup}
                />
              </div>

              {/* Delivery Date */}
              {bookingType === 'goods-booking' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    {t('deliveryDate')}
                  </label>
                  <input
                    type="date"
                    value={formData.deliveryDate}
                    onChange={(e) => handleChange('deliveryDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                    min={formData.pickupDate || today()}
                  />
                </div>
              )}

              {/* Agreed Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <IndianRupee className="w-4 h-4 inline mr-1" />
                  {t('agreedPrice')} (₹) *
                </label>
                <input
                  type="number"
                  value={formData.agreedPrice}
                  onChange={(e) => handleChange('agreedPrice', e.target.value)}
                  placeholder={t('enterAgreedPrice')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                  required
                  min="1"
                  step="1"
                />
              </div>

              {/* Contact Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <User className="w-4 h-4 inline mr-1" />
                  {t('yourName')} *
                </label>
                <input
                  type="text"
                  value={formData.contactName}
                  onChange={(e) => handleChange('contactName', e.target.value)}
                  placeholder={t('yourName')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                  required
                />
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Phone className="w-4 h-4 inline mr-1" />
                  {t('yourPhone')} *
                </label>
                <input
                  type="tel"
                  value={formData.contactPhone}
                  onChange={(e) => handleChange('contactPhone', e.target.value)}
                  placeholder={t('yourPhone')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('additionalNotes')}
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder={t('bookingNotesPlaceholder')}
                  maxLength={500}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-green focus:border-transparent"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                disabled={isSubmitting}
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-primary-green text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting}
              >
                {isSubmitting ? t('sending') : t('sendBookingRequest')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
