import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Truck, 
  Package, 
  Trash2, 
  MapPin,
  Calendar,
  Phone,
  Pencil,
  Pause,
  Play
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { canChange, formatDate, formatNumber, isOpen, placeLabel, vehicleLabel } from '../utils/format';
import { trucksAPI, goodsAPI, getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';

const MyListings = () => {
  const { userType, language, t } = useUser();
  const [myTrucks, setMyTrucks] = useState([]);
  const [myGoods, setMyGoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(userType === 'truck_driver' ? 'trucks' : 'goods');

  const fetchMyListings = useCallback(async () => {
    setLoading(true);
    try {
      const [trucksResponse, goodsResponse] = await Promise.all([
        trucksAPI.getAll({ mine: true }),
        goodsAPI.getAll({ mine: true })
      ]);

      setMyTrucks(trucksResponse.data || []);
      setMyGoods(goodsResponse.data || []);
    } catch (error) {
      console.error('Failed to fetch listings:', error);
      toast.error(t('loadListingsFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchMyListings();
  }, [fetchMyListings]);

  const handleDeleteTruck = async (truckId) => {
    if (!window.confirm(t('confirmDeleteTruck'))) {
      return;
    }

    try {
      await trucksAPI.delete(truckId);
      toast.success(t('listingDeleted'));
      setMyTrucks(myTrucks.filter(truck => truck._id !== truckId));
    } catch (error) {
      console.error('Failed to delete truck:', error);
      toast.error(getErrorMessage(error, t('deleteFailed')));
    }
  };

  const handleDeleteGoods = async (goodsId) => {
    if (!window.confirm(t('confirmDeleteGoods'))) {
      return;
    }

    try {
      await goodsAPI.delete(goodsId);
      toast.success(t('listingDeleted'));
      setMyGoods(myGoods.filter(goods => goods._id !== goodsId));
    } catch (error) {
      console.error('Failed to delete goods:', error);
      toast.error(getErrorMessage(error, t('deleteFailed')));
    }
  };

  // Hide a listing from others without deleting it, or show it again
  const handlePause = async (listing, listingsAPI, setListings) => {
    try {
      const { data } = await listingsAPI.updateAvailability(listing._id, { isAvailable: !isOpen(listing) });
      setListings(listings => listings.map(item => (item._id === data._id ? data : item)));
      toast.success(t(isOpen(data) ? 'listingResumed' : 'listingPaused'));
    } catch (error) {
      toast.error(getErrorMessage(error, t('saveFailed')));
    }
  };

  const renderActions = (listing, path, listingsAPI, setListings) => {
    if (!canChange(listing)) {
      return listing.status === 'delivered' ? null : (
        <p className="text-xs text-gray-500">{t('lockedWhileBooked')}</p>
      );
    }
    const button = 'flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-lg border transition-colors';
    return (
      <div className="flex gap-2">
        <Link to={`/my-listings/${path}/${listing._id}/edit`} className={`${button} border-primary-green text-primary-green hover:bg-green-50`}>
          <Pencil className="w-4 h-4" />
          {t('edit')}
        </Link>
        <button onClick={() => handlePause(listing, listingsAPI, setListings)} className={`${button} border-gray-300 text-gray-700 hover:bg-gray-50`}>
          {isOpen(listing) ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {t(isOpen(listing) ? 'pause' : 'resume')}
        </button>
      </div>
    );
  };

  const renderTruckCard = (truck) => (
    <motion.div
      key={truck._id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Truck className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-gray-900">
              {truck.vehicleModel || 'Truck'}
            </h3>
            <p className="text-sm text-gray-500">{truck.vehicleNumber}</p>
          </div>
        </div>
        <button
          onClick={() => handleDeleteTruck(truck._id)}
          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title={t('deleteListing')}
          aria-label={t('deleteListing')}
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-gray-600">
          <Package className="w-4 h-4" />
          <span className="text-sm">{vehicleLabel(t, truck.vehicleType)}</span>
          <span className="text-sm">• {formatNumber(truck.capacity?.weight)} {t('kg')}</span>
        </div>

        <div className="flex items-center gap-2 text-gray-600">
          <MapPin className="w-4 h-4" />
          <span className="text-sm">
            {[placeLabel(truck.currentLocation), placeLabel(truck.destinationLocation)].filter(Boolean).join(' → ')}
          </span>
        </div>

        <div className="flex items-center gap-2 text-gray-600">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">
            {t('availableFrom')}: {formatDate(truck.availableFrom, language)}
          </span>
        </div>

        <div className="flex items-center gap-2 text-gray-600">
          <Phone className="w-4 h-4" />
          <span className="text-sm">{truck.driverContact?.phone}</span>
        </div>

        <div className="pt-3 border-t flex justify-between items-center">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            truck.status === 'available' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-gray-100 text-gray-800'
          }`}>
            {t(`status_${truck.status || 'available'}`)}
          </span>
          <span className="text-lg font-bold text-primary-green">
            ₹{truck.pricePerKm}{t('perKm')}
          </span>
        </div>
        {renderActions(truck, 'trucks', trucksAPI, setMyTrucks)}
      </div>
    </motion.div>
  );

  const renderGoodsCard = (goods) => (
    <motion.div
      key={goods._id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            <Package className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-gray-900">
              {t(goods.cargoType)}
            </h3>
            <p className="text-sm text-gray-500">{formatNumber(goods.weight)} {t('kg')}</p>
          </div>
        </div>
        <button
          onClick={() => handleDeleteGoods(goods._id)}
          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title={t('deleteListing')}
          aria-label={t('deleteListing')}
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-3">
        {goods.description && (
          <p className="text-sm text-gray-600 whitespace-pre-line break-words">{goods.description}</p>
        )}

        <div className="flex items-center gap-2 text-gray-600">
          <MapPin className="w-4 h-4" />
          <span className="text-sm">
            {goods.pickupLocation?.city} → {goods.deliveryLocation?.city}
          </span>
        </div>

        <div className="flex items-center gap-2 text-gray-600">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">
            {t('pickup')}: {formatDate(goods.pickupDate, language)}
          </span>
        </div>

        {goods.deliveryDate && (
          <div className="flex items-center gap-2 text-gray-600">
            <Calendar className="w-4 h-4" />
            <span className="text-sm">
              {t('deliverBy')}: {formatDate(goods.deliveryDate, language)}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-gray-600">
          <Phone className="w-4 h-4" />
          <span className="text-sm">{goods.contactPerson?.phone}</span>
        </div>

        {(goods.requiresRefrigeration || goods.fragile || goods.requiresInsurance) && (
          <div className="flex flex-wrap gap-1">
            {goods.requiresRefrigeration && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                ❄️ {t('refrigerationNeeded')}
              </span>
            )}
            {goods.fragile && (
              <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                ⚠️ {t('fragile')}
              </span>
            )}
            {goods.requiresInsurance && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                🛡️ {t('insuranceNeeded')}
              </span>
            )}
          </div>
        )}

        <div className="pt-3 border-t flex justify-between items-center">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            goods.status === 'posted' 
              ? 'bg-green-100 text-green-800' 
              : goods.status === 'assigned'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {t(`status_${goods.status || 'posted'}`)}
          </span>
          {goods.estimatedPrice && (
            <span className="text-lg font-bold text-primary-green">
              ₹{formatNumber(goods.estimatedPrice)}
            </span>
          )}
        </div>
        {renderActions(goods, 'goods', goodsAPI, setMyGoods)}
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('myListings')}</h1>
          <p className="text-gray-600">{t('manageListings')}</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b">
          <button
            onClick={() => setActiveTab('trucks')}
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === 'trucks'
                ? 'text-primary-green border-b-2 border-primary-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5" />
              <span>{t('myTrucks')} ({myTrucks.length})</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('goods')}
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === 'goods'
                ? 'text-primary-green border-b-2 border-primary-green'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              <span>{t('myGoods')} ({myGoods.length})</span>
            </div>
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-green mx-auto"></div>
            <p className="mt-4 text-gray-600">{t('loadingListings')}</p>
          </div>
        ) : (
          <>
            {/* Trucks Tab */}
            {activeTab === 'trucks' && (
              <div>
                {myTrucks.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myTrucks.map(renderTruckCard)}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white rounded-lg">
                    <Truck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('noTrucksPosted')}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {t('noTrucksPostedHint')}
                    </p>
                    <Link
                      to="/post-truck"
                      className="inline-block px-6 py-3 bg-primary-green text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      {t('postTruck')}
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Goods Tab */}
            {activeTab === 'goods' && (
              <div>
                {myGoods.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myGoods.map(renderGoodsCard)}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white rounded-lg">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('noGoodsPosted')}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {t('noGoodsPostedHint')}
                    </p>
                    <Link
                      to="/post-goods"
                      className="inline-block px-6 py-3 bg-primary-green text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      {t('postGoods')}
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

export default MyListings;
