import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Package, 
  Truck, 
  Calendar, 
  IndianRupee, 
  User, 
  Phone, 
  MapPin,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Mail
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { formatDate, formatDateTime, formatNumber, placeLabel, vehicleLabel } from '../utils/format';
import { bookingsAPI, getErrorMessage } from '../utils/api';
import { bookingsChanged } from '../utils/usePendingRequests';
import CountBadge from '../components/CountBadge';
import toast from 'react-hot-toast';

const Bookings = () => {
  const { user, userType, language, t } = useUser();
  // Chosen after the first load, so that requests that need an answer come first
  const [activeTab, setActiveTab] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const isReceivedByMe = (booking) => booking.requestedTo?._id === user?._id;
  const receivedBookings = bookings.filter(isReceivedByMe);
  const sentBookings = bookings.filter(booking => !isReceivedByMe(booking));
  const waiting = receivedBookings.filter(booking => booking.status === 'pending').length;
  const currentBookings = bookings.filter(booking => booking.status === 'accepted');

  const fetchBookings = useCallback(async () => {
    try {
      // /bookings/received only lists pending requests, so accepted ones would
      // disappear for the person who accepted them. Load everything and split it.
      const response = await bookingsAPI.getAll();
      const list = response.data || [];
      setBookings(list);
      const needsAnswer = list.some(booking => booking.requestedTo?._id === user?._id && booking.status === 'pending');
      setActiveTab(tab => tab || (needsAnswer ? 'received' : 'current'));
      bookingsChanged();
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error(t('loadBookingsFailed'));
      setActiveTab(tab => tab || 'current');
    } finally {
      setLoading(false);
    }
  }, [t, user?._id]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleAccept = async (bookingId) => {
    try {
      const response = await bookingsAPI.accept(bookingId);
      
      if (response.success) {
        toast.success(t('bookingAccepted'));
        fetchBookings(); // Refresh the list
      }
    } catch (error) {
      console.error('Failed to accept booking:', error);
      toast.error(getErrorMessage(error, t('acceptFailed')));
    }
  };

  const handleReject = async (bookingId) => {
    const reason = window.prompt(t('rejectReason'));
    if (reason === null) return; // Cancel was pressed

    try {
      const response = await bookingsAPI.reject(bookingId, reason.trim() || undefined);
      
      if (response.success) {
        toast.success(t('bookingRejected'));
        fetchBookings(); // Refresh the list
      }
    } catch (error) {
      console.error('Failed to reject booking:', error);
      toast.error(getErrorMessage(error, t('rejectFailed')));
    }
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm(t('confirmCancel'))) {
      return;
    }

    try {
      const response = await bookingsAPI.cancel(bookingId);
      
      if (response.success) {
        toast.success(t('bookingCancelled'));
        fetchBookings(); // Refresh the list
      }
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      toast.error(getErrorMessage(error, t('cancelFailed')));
    }
  };

  const handleComplete = async (bookingId) => {
    if (!window.confirm(t('confirmComplete'))) {
      return;
    }

    try {
      const response = await bookingsAPI.complete(bookingId);
      
      if (response.success) {
        toast.success(t('bookingCompleted'));
        fetchBookings(); // Refresh the list
      }
    } catch (error) {
      console.error('Failed to complete booking:', error);
      toast.error(getErrorMessage(error, t('completeFailed')));
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="w-4 h-4" /> },
      accepted: { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-4 h-4" /> },
      rejected: { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-4 h-4" /> },
      cancelled: { color: 'bg-gray-100 text-gray-800', icon: <XCircle className="w-4 h-4" /> },
      completed: { color: 'bg-blue-100 text-blue-800', icon: <CheckCircle className="w-4 h-4" /> }
    };

    const badge = badges[status] || badges.pending;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${badge.color}`}>
        {badge.icon}
        {t(`status_${status}`)}
      </span>
    );
  };

  const renderBookingCard = (booking, isReceived) => {
    const isTruckBooking = booking.bookingType === 'truck-booking';
    const otherParty = isReceived ? booking.requestedBy : booking.requestedTo;
    // contactDetails belongs to the requester, so only the receiver should call it
    const contact = isReceived ? { ...otherParty, ...booking.contactDetails } : otherParty;

    return (
      <motion.div
        key={booking._id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6"
      >
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              isTruckBooking ? 'bg-blue-100' : 'bg-green-100'
            }`}>
              {isTruckBooking ? (
                <Truck className="w-6 h-6 text-blue-600" />
              ) : (
                <Package className="w-6 h-6 text-green-600" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-lg text-gray-900">
                {isTruckBooking ? t('truckBooking') : t('goodsBooking')}
              </h3>
              <p className="text-sm text-gray-500">
                {t(isReceived ? 'requestFrom' : 'requestTo', { name: otherParty?.name })}
              </p>
            </div>
          </div>
          {getStatusBadge(booking.status)}
        </div>

        {/* Item Details */}
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">
            {isTruckBooking ? (
              <>
                {vehicleLabel(t, booking.truck?.vehicleType)} - {booking.truck?.vehicleNumber}
              </>
            ) : (
              <>
                {t(booking.goods?.cargoType)} - {formatNumber(booking.goods?.weight)} {t('kg')}
              </>
            )}
          </h4>
          <div className="space-y-1 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>
                {[placeLabel(booking.pickupLocation), placeLabel(booking.deliveryLocation)].filter(Boolean).join(' → ')}
              </span>
            </div>
          </div>
        </div>

        {/* Booking Details */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
              <Calendar className="w-4 h-4" />
              <span className="font-medium">{t('pickupDate')}</span>
            </div>
            <p className="text-gray-900">{formatDate(booking.pickupDate, language)}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
              <IndianRupee className="w-4 h-4" />
              <span className="font-medium">{t('agreedPrice')}</span>
            </div>
            <p className="text-gray-900 font-semibold">₹{formatNumber(booking.agreedPrice)}</p>
          </div>
        </div>

        {/* Contact Details */}
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <h5 className="font-medium text-gray-900 mb-2">{t('contactInformation')}</h5>
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-2 text-gray-700">
              <User className="w-4 h-4" />
              <span>{contact?.name}</span>
            </div>
            {contact?.phone && (
              <div className="flex items-center gap-2 text-gray-700">
                <Phone className="w-4 h-4" />
                <a href={`tel:${contact.phone}`} className="hover:text-primary-green">
                  {contact.phone}
                </a>
              </div>
            )}
            {otherParty?.email && (
              <div className="flex items-center gap-2 text-gray-700">
                <Mail className="w-4 h-4" />
                <a href={`mailto:${otherParty.email}`} className="hover:text-primary-green">
                  {otherParty.email}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {booking.notes && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>{t('note')}:</strong> {booking.notes}
            </p>
          </div>
        )}

        {/* Response Message */}
        {booking.response?.message && (
          <div className="mb-4 p-3 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
            <p className="text-sm text-gray-700">
              <strong>{t('response')}:</strong> {booking.response.message}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2">
          {isReceived && booking.status === 'pending' && (
            <>
              <button
                onClick={() => handleAccept(booking._id)}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                {t('accept')}
              </button>
              <button
                onClick={() => handleReject(booking._id)}
                className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                {t('reject')}
              </button>
            </>
          )}

          {!isReceived && booking.status === 'pending' && (
            <button
              onClick={() => handleCancel(booking._id)}
              className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors"
            >
              {t('cancelRequest')}
            </button>
          )}

          {booking.status === 'accepted' && (
            <>
              <button
                onClick={() => handleComplete(booking._id)}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                {t('markCompleted')}
              </button>
              {contact?.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="flex-1 bg-primary-green text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  {t('call')}
                </a>
              )}
              <button
                onClick={() => handleCancel(booking._id)}
                className="flex-1 border border-red-300 text-red-700 py-2 px-4 rounded-lg hover:bg-red-50 transition-colors"
              >
                {t('cancelBooking')}
              </button>
            </>
          )}
        </div>

        {/* Timestamp */}
        <div className="mt-3 text-xs text-gray-500 text-center">
          {t('requestedOn', { date: formatDateTime(booking.createdAt, language) })}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('myBookings')}</h1>
          <p className="text-gray-600">{t('manageBookings')}</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b overflow-x-auto">
          <button
            onClick={() => setActiveTab('current')}
            className={`pb-3 px-4 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'current'
                ? 'text-primary-green border-b-2 border-primary-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>{t('currentBookings')} ({currentBookings.length})</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('received')}
            className={`pb-3 px-4 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'received'
                ? 'text-primary-green border-b-2 border-primary-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>{t('received')} ({receivedBookings.length})</span>
              <CountBadge count={waiting} />
            </div>
          </button>
          <button
            onClick={() => setActiveTab('sent')}
            className={`pb-3 px-4 font-medium transition-colors whitespace-nowrap ${
              activeTab === 'sent'
                ? 'text-primary-green border-b-2 border-primary-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span>{t('sent')} ({sentBookings.length})</span>
            </div>
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto"></div>
            <p className="mt-4 text-gray-600">{t('loadingBookings')}</p>
          </div>
        ) : (
          <>
            {/* Current Bookings */}
            {activeTab === 'current' && (
              <div>
                {currentBookings.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {currentBookings.map(booking => renderBookingCard(booking, isReceivedByMe(booking)))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white rounded-lg">
                    <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('noCurrentBookings')}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {t('noCurrentBookingsHint')}
                    </p>
                    <Link
                      to={userType === 'truck_driver' ? '/goods' : '/trucks'}
                      className="inline-block px-6 py-3 bg-primary-green text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      {t(userType === 'truck_driver' ? 'browseGoods' : 'browseTrucks')}
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Received Bookings */}
            {activeTab === 'received' && (
              <div>
                {receivedBookings.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {receivedBookings.map(booking => renderBookingCard(booking, true))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white rounded-lg">
                    <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('noReceivedBookings')}
                    </h3>
                    <p className="text-gray-600">
                      {t(userType === 'truck_driver' ? 'noReceivedTruckHint' : 'noReceivedGoodsHint')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Sent Bookings */}
            {activeTab === 'sent' && (
              <div>
                {sentBookings.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {sentBookings.map(booking => renderBookingCard(booking, false))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white rounded-lg">
                    <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('noSentBookings')}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {t(userType === 'truck_driver' ? 'noSentGoodsHint' : 'noSentTruckHint')}
                    </p>
                    <Link
                      to={userType === 'truck_driver' ? '/goods' : '/trucks'}
                      className="inline-block px-6 py-3 bg-primary-green text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      {t(userType === 'truck_driver' ? 'browseGoods' : 'browseTrucks')}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Bookings;
