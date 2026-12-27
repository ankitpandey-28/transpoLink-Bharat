import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Package, 
  MapPin, 
  IndianRupee, 
  FileText, 
  Upload,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useUser } from '../context/UserContext';
import { CARGO_TYPES, TRUCK_OPTIONS, parseLocation, today } from '../utils/format';
import { goodsAPI, getErrorMessage } from '../utils/api';
import toast from 'react-hot-toast';

const PostGoods = () => {
  const { t, language } = useUser();
  const formRef = useRef(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    // Step 1: Basic Information
    title: '',
    description: '',
    category: '',
    weight: '',
    dimensions: '',
    
    // Step 2: Location & Timing
    pickupLocation: '',
    deliveryLocation: '',
    pickupDate: '',
    deliveryDate: '',
    isUrgent: false,
    
    // Step 3: Requirements & Budget
    truckType: '',
    specialRequirements: '',
    budget: '',
    paymentTerms: '',
    
    // Step 4: Contact Information
    contactName: '',
    phone: '',
    additionalNotes: ''
  });

  const categories = CARGO_TYPES.map((type) => ({ value: type, label: t(type) }));

  // Indian truck type requirements
  const truckTypes = [
    ...TRUCK_OPTIONS.map((option) => ({ value: option.value, label: option[language] })),
    { value: 'any', label: t('anyType') }
  ];

  const paymentTerms = ['immediatePayment', 'net30', 'net60', 'uponDelivery', 'negotiable'];

  const steps = [
    { number: 1, title: t('goodsInformation'), icon: <Package className="w-5 h-5" /> },
    { number: 2, title: t('locationTiming'), icon: <MapPin className="w-5 h-5" /> },
    { number: 3, title: t('requirementsBudget'), icon: <IndianRupee className="w-5 h-5" /> },
    { number: 4, title: t('contactDetails'), icon: <FileText className="w-5 h-5" /> }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const nextStep = () => {
    // Ask for missing fields now: the browser cannot check a step that is no longer shown
    if (!formRef.current.reportValidity()) return;
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (currentStep < 4) {
      // Enter was pressed before the last step
      nextStep();
      return;
    }
    setIsSubmitting(true);

    try {
      // The listing has no separate fields for these, so keep them in its notes
      const truckType = truckTypes.find((type) => type.value === formData.truckType)?.label;
      const notes = [
        formData.isUrgent && t('urgent'),
        truckType && `${t('preferredTruckType')}: ${truckType}`,
        formData.dimensions && `${t('dimensions')}: ${formData.dimensions}`,
        formData.paymentTerms && `${t('paymentTerms')}: ${t(formData.paymentTerms)}`,
        formData.specialRequirements,
        formData.additionalNotes
      ].filter(Boolean).join('\n');
      const needs = formData.specialRequirements.toLowerCase();

      // Prepare data for backend matching Goods model schema
      const goodsData = {
        cargoType: formData.category,
        description: `${formData.title}\n${formData.description}`,
        weight: parseFloat(formData.weight),
        pickupLocation: parseLocation(formData.pickupLocation),
        deliveryLocation: parseLocation(formData.deliveryLocation),
        pickupDate: formData.pickupDate,
        deliveryDate: formData.deliveryDate || undefined,
        estimatedPrice: formData.budget ? parseFloat(formData.budget) : undefined,
        requiresRefrigeration: formData.truckType === 'refrigerated' || /refrigerat|temperature|रेफ्रिजरे|तापमान/.test(needs),
        fragile: /fragile|नाजुक|नाज़ुक/.test(needs),
        contactPerson: {
          name: formData.contactName,
          phone: formData.phone
        },
        notes: notes || undefined
      };

      // Call backend API
      const response = await goodsAPI.create(goodsData);

      if (response.success) {
        toast.success(t('postRequestSuccess'), {
          duration: 4000,
          position: 'top-center',
        });

        // Reset form
        setFormData({
          title: '',
          description: '',
          category: '',
          weight: '',
          dimensions: '',
          pickupLocation: '',
          deliveryLocation: '',
          pickupDate: '',
          deliveryDate: '',
          isUrgent: false,
          truckType: '',
          specialRequirements: '',
          budget: '',
          paymentTerms: '',
          contactName: '',
          phone: '',
          additionalNotes: ''
        });
        setCurrentStep(1);
      }
    } catch (error) {
      console.error('Failed to post goods:', error);
      
      const errorMessage = getErrorMessage(error, t('postGoodsFailed'));
      
      toast.error(errorMessage, {
        duration: 5000,
        position: 'top-center',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('requestTitle')} *
        </label>
        <input
          type="text"
          value={formData.title}
          maxLength={100}
          onChange={(e) => handleInputChange('title', e.target.value)}
          placeholder={t('requestTitlePlaceholder')}
          className="input-field"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('description')} *
        </label>
        <textarea
          value={formData.description}
          maxLength={390}
          onChange={(e) => handleInputChange('description', e.target.value)}
          placeholder={t('descriptionPlaceholder')}
          rows={4}
          className="input-field"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('cargoType')} *
          </label>
          <select
            value={formData.category}
            onChange={(e) => handleInputChange('category', e.target.value)}
            className="input-field"
            required
          >
            <option value="">{t('selectCargoType')}</option>
            {categories.map(category => (
              <option key={category.value} value={category.value}>{category.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('weightInKg')} *
          </label>
          <input
            type="number"
            value={formData.weight}
            onChange={(e) => handleInputChange('weight', e.target.value)}
            placeholder={t('weightExample')}
            className="input-field"
            required
            min="1"
            step="1"
          />
          <p className="text-xs text-gray-500 mt-1">{t('weightHelp')}</p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('dimensionsFeet')}
        </label>
        <input
          type="text"
          value={formData.dimensions}
          maxLength={40}
          onChange={(e) => handleInputChange('dimensions', e.target.value)}
          placeholder={t('dimensionsPlaceholder')}
          className="input-field"
        />
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('pickupLocation')} *
          </label>
          <input
            type="text"
            value={formData.pickupLocation}
            onChange={(e) => handleInputChange('pickupLocation', e.target.value)}
            placeholder={t('cityExample')}
            className="input-field"
            required
          />
          <p className="text-xs text-gray-500 mt-1">{t('cityHelp')}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('deliveryLocation')} *
          </label>
          <input
            type="text"
            value={formData.deliveryLocation}
            onChange={(e) => handleInputChange('deliveryLocation', e.target.value)}
            placeholder={t('cityExample')}
            className="input-field"
            required
          />
          <p className="text-xs text-gray-500 mt-1">{t('cityHelp')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('pickupDate')} *
          </label>
          <input
            type="date"
            value={formData.pickupDate}
            min={today()}
            onChange={(e) => handleInputChange('pickupDate', e.target.value)}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('deliveryDate')}
          </label>
          <input
            type="date"
            value={formData.deliveryDate}
            min={formData.pickupDate || today()}
            onChange={(e) => handleInputChange('deliveryDate', e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <input
          type="checkbox"
          id="isUrgent"
          checked={formData.isUrgent}
          onChange={(e) => handleInputChange('isUrgent', e.target.checked)}
          className="w-4 h-4 text-primary-green focus:ring-primary-green border-gray-300 rounded"
        />
        <label htmlFor="isUrgent" className="text-sm font-medium text-gray-700">
          {t('urgentDeliveryRequired')}
        </label>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('preferredTruckType')}
        </label>
        <select
          value={formData.truckType}
          onChange={(e) => handleInputChange('truckType', e.target.value)}
          className="input-field"
        >
          <option value="">{t('selectTruckType')}</option>
          {truckTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('specialRequirements')}
        </label>
        <textarea
          value={formData.specialRequirements}
          maxLength={100}
          onChange={(e) => handleInputChange('specialRequirements', e.target.value)}
          placeholder={t('specialRequirementsPlaceholder')}
          rows={3}
          className="input-field"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('budgetRange')}
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={formData.budget}
            onChange={(e) => handleInputChange('budget', e.target.value)}
            placeholder={t('budgetPlaceholder')}
            className="input-field"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('paymentTerms')}
          </label>
          <select
            value={formData.paymentTerms}
            onChange={(e) => handleInputChange('paymentTerms', e.target.value)}
            className="input-field"
          >
            <option value="">{t('selectPaymentTerms')}</option>
            {paymentTerms.map(term => (
              <option key={term} value={term}>{t(term)}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('contactName')} *
          </label>
          <input
            type="text"
            value={formData.contactName}
            onChange={(e) => handleInputChange('contactName', e.target.value)}
            placeholder={t('yourFullName')}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('phoneNumber')} *
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder={t('phonePlaceholder')}
            className="input-field"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('additionalNotes')}
        </label>
        <textarea
          value={formData.additionalNotes}
          maxLength={150}
          onChange={(e) => handleInputChange('additionalNotes', e.target.value)}
          placeholder={t('additionalNotesPlaceholder')}
          rows={3}
          className="input-field"
        />
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  return (
    <div className="pt-16 min-h-screen bg-gray-50">
      {/* Header */}
      <section className="gradient-bg text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              {t('postYourGoods')}
            </h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              {t('postGoodsDescription')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Form */}
      <section className="py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="card bg-white p-8 rounded-lg shadow"
          >
            {/* Progress Steps */}
            <div className="mb-8">
              <p className="lg:hidden mb-4 font-medium text-primary-green">
                {currentStep}/4 {steps[currentStep - 1].title}
              </p>
              <div className="flex items-center justify-between">
                {steps.map((step, index) => (
                  <div key={step.number} className="flex items-center">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                      currentStep >= step.number
                        ? 'bg-primary-green border-primary-green text-white'
                        : 'border-gray-300 text-gray-500'
                    }`}>
                      {currentStep > step.number ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        step.icon
                      )}
                    </div>
                    <div className="ml-3 hidden lg:block">
                      <div className={`text-sm font-medium ${
                        currentStep >= step.number ? 'text-primary-green' : 'text-gray-500'
                      }`}>
                        {step.title}
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div className={`w-4 sm:w-16 h-0.5 mx-2 sm:mx-4 ${
                        currentStep > step.number ? 'bg-primary-green' : 'bg-gray-300'
                      }`} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
              {renderCurrentStep()}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors duration-200 ${
                    currentStep === 1
                      ? 'text-gray-400 cursor-not-allowed'
                      : 'text-gray-700 hover:text-primary-green'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('previous')}</span>
                </button>

                {currentStep < 4 ? (
                  <button
                    key="next"
                    type="button"
                    onClick={nextStep}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <span>{t('next')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    key="submit"
                    type="submit"
                    disabled={isSubmitting}
                    className={`btn-secondary flex items-center space-x-2 ${
                      isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>{t('loading')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t('postRequest')}</span>
                        <Upload className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </motion.div>

          {/* Tips Card */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-8 card bg-blue-50 border-blue-200 p-6 rounded-lg"
          >
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="text-lg font-semibold text-blue-900 mb-2">
                  {t('tipsForBetterResponses')}
                </h3>
                <ul className="text-blue-800 space-y-1 text-sm list-disc list-inside">
                  <li>{t('tip1')}</li>
                  <li>{t('tip2')}</li>
                  <li>{t('tip3')}</li>
                  <li>{t('tip4')}</li>
                  <li>{t('tip5')}</li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default PostGoods;
