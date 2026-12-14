import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addToCart,
  buyNow,
  checkoutCart,
  dismissConfirmation,
  removeFromCart,
  setCurrentPage,
  setSearchText,
  setSelectedCategory,
  updateQty,
} from '../features/pharmacy/pharmacySlice';
import '../styles/pharmacy.css';

function formatPrice(price) {
  return `₹${Number(price).toLocaleString('en-IN')}`;
}

function MedicineDetails({ medicine, close }) {
  const dispatch = useDispatch();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') close();
    }

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [close]);

  function addMedicine() {
    dispatch(addToCart({ ...medicine, quantity }));
    close();
  }

  function buyMedicine() {
    dispatch(buyNow({ medicine, quantity }));
    close();
  }

  return (
    <div className="modal-backdrop pharmacy-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) close();
    }}>
      <section className="modal-card pharmacy-detail-modal" role="dialog" aria-modal="true">
        <header className="modal-heading">
          <div>
            <span className="eyebrow">Medicine details</span>
            <h2>{medicine.name}</h2>
          </div>
          <button className="modal-close" onClick={close} aria-label="Close">×</button>
        </header>
        <div className="pharmacy-detail-content">
          <img src={medicine.imageUrl} alt={medicine.name} />
          <div>
            <span className={`medicine-badge ${medicine.prescriptionType === 'Rx' ? 'rx' : ''}`}>
              {medicine.prescriptionType}
            </span>
            <p className="pharmacy-detail-description">{medicine.description}</p>
            <dl className="medicine-details-list">
              <div><dt>Category</dt><dd>{medicine.category}</dd></div>
              <div><dt>Strength</dt><dd>{medicine.strength}</dd></div>
              <div><dt>Dosage form</dt><dd>{medicine.dosageForm}</dd></div>
              <div><dt>Brand</dt><dd>{medicine.brand}</dd></div>
              <div><dt>Prescription</dt><dd>{medicine.prescriptionType}{medicine.prescriptionRequired ? ' required' : ''}</dd></div>
              <div><dt>Price</dt><dd>{formatPrice(medicine.priceINR)}</dd></div>
              <div><dt>Stock</dt><dd>{medicine.stock} available</dd></div>
              <div><dt>Manufacturer</dt><dd>{medicine.manufacturer}</dd></div>
              <div><dt>Expiry date</dt><dd>{medicine.expiryDate}</dd></div>
            </dl>
            {medicine.prescriptionRequired && <p className="pharmacy-rx-note">A valid prescription is required.</p>}
            <div className="pharmacy-detail-actions">
              <label>
                Quantity
                <select value={quantity} onChange={event => setQuantity(Number(event.target.value))}>
                  {Array.from({ length: Math.min(medicine.stock, 10) }, (_, index) => (
                    <option key={index + 1} value={index + 1}>{index + 1}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-primary" disabled={!medicine.stock} onClick={addMedicine}>Add to Cart</button>
              <button className="btn btn-ghost" disabled={!medicine.stock} onClick={buyMedicine}>Buy Now</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ShoppingCart({ items, close, medicines }) {
  const dispatch = useDispatch();
  const total = items.reduce((sum, item) => sum + item.priceINR * item.quantity, 0);

  return (
    <div className="modal-backdrop pharmacy-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) close();
    }}>
      <section className="modal-card pharmacy-cart-modal" role="dialog" aria-modal="true">
        <header className="modal-heading">
          <h2>Your cart</h2>
          <button className="modal-close" onClick={close} aria-label="Close cart">×</button>
        </header>
        <div className="modal-body">
          {items.length === 0 ? (
            <p className="pharmacy-empty-cart">Your cart is empty.</p>
          ) : (
            <>
              <div className="pharmacy-cart-items">
                {items.map(item => {
                  const medicine = medicines.find(row => row.id === item.id);
                  return (
                    <div className="pharmacy-cart-item" key={item.id}>
                      <img src={item.imageUrl} alt="" />
                      <div className="pharmacy-cart-name">
                        <strong>{item.name}</strong>
                        <span>{item.strength}</span>
                        <span>{formatPrice(item.priceINR)} each</span>
                      </div>
                      <label className="sr-only" htmlFor={`qty-${item.id}`}>Quantity</label>
                      <input id={`qty-${item.id}`} type="number" min="1" max={medicine?.stock}
                        value={item.quantity}
                        onChange={event => dispatch(updateQty({ id: item.id, quantity: event.target.value }))} />
                      <button className="pharmacy-remove" onClick={() => dispatch(removeFromCart(item.id))}>Remove</button>
                    </div>
                  );
                })}
              </div>
              <div className="pharmacy-cart-total"><span>Subtotal</span><strong>{formatPrice(total)}</strong></div>
              <p className="pharmacy-cart-hint">This demo checkout places a sample order.</p>
            </>
          )}
        </div>
        {items.length > 0 && (
          <footer className="modal-actions">
            <button className="btn btn-primary" onClick={() => { dispatch(checkoutCart()); close(); }}>
              Place demo order
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}

export default function Pharmacy() {
  const dispatch = useDispatch();
  const pharmacy = useSelector(state => state.pharmacy);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [cartIsOpen, setCartIsOpen] = useState(false);

  const search = pharmacy.searchText.trim().toLowerCase();
  const filteredMedicines = pharmacy.medicines.filter(medicine => {
    const matchesSearch = !search || [medicine.name, medicine.brand, medicine.category, medicine.strength]
      .some(value => value.toLowerCase().includes(search));
    const matchesCategory = pharmacy.selectedCategory === 'All' || medicine.category === pharmacy.selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const pageCount = Math.max(1, Math.ceil(filteredMedicines.length / pharmacy.itemsPerPage));
  const currentPage = Math.min(pharmacy.currentPage, pageCount);
  const firstIndex = (currentPage - 1) * pharmacy.itemsPerPage;
  const pageMedicines = filteredMedicines.slice(firstIndex, firstIndex + pharmacy.itemsPerPage);
  const cartCount = pharmacy.cart.reduce((sum, item) => sum + item.quantity, 0);
  const firstResult = filteredMedicines.length ? firstIndex + 1 : 0;
  const lastResult = Math.min(firstIndex + pharmacy.itemsPerPage, filteredMedicines.length);

  useEffect(() => {
    if (currentPage !== pharmacy.currentPage) dispatch(setCurrentPage(currentPage));
  }, [currentPage, pharmacy.currentPage, dispatch]);

  return (
    <main className="pharmacy-page">
      <section className="page-hero pharmacy-hero">
        <div className="container pharmacy-hero-inner">
          <div>
            <span className="eyebrow">MediSphere Pharmacy</span>
            <h1>Your everyday health, delivered with care.</h1>
            <p>Shop trusted essentials and browse our pharmacy catalogue.</p>
          </div>
          <div className="pharmacy-hero-art" aria-hidden="true"><span>✚</span><small>Care, in every dose</small></div>
        </div>
      </section>

      <section className="section pharmacy-content">
        <div className="container">
          {pharmacy.confirmation && (
            <div className="pharmacy-confirmation" role="status">
              <span>{pharmacy.confirmation}</span>
              <button onClick={() => dispatch(dismissConfirmation())} aria-label="Dismiss">×</button>
            </div>
          )}

          <div className="pharmacy-toolbar">
            <div className="pharmacy-search-wrap">
              <label className="sr-only" htmlFor="pharmacy-search">Search medicines</label>
              <span aria-hidden="true">⌕</span>
              <input id="pharmacy-search" className="form-control" type="search"
                placeholder="Search medicines, brands, or categories"
                value={pharmacy.searchText}
                onChange={event => dispatch(setSearchText(event.target.value))} />
            </div>
            <button className="btn btn-primary pharmacy-cart-button" onClick={() => setCartIsOpen(true)}>
              Cart <span>{cartCount}</span>
            </button>
          </div>

          <div className="pharmacy-filters">
            <div className="pharmacy-category-pills" aria-label="Filter by category">
              <button className={`pill-btn ${pharmacy.selectedCategory === 'All' ? 'active' : ''}`}
                onClick={() => dispatch(setSelectedCategory('All'))}>All</button>
              {pharmacy.categories.map(category => (
                <button key={category.id}
                  className={`pill-btn ${pharmacy.selectedCategory === category.name ? 'active' : ''}`}
                  onClick={() => dispatch(setSelectedCategory(category.name))}>
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pharmacy-results-heading">
            <div>
              <h2>Shop medicines</h2>
              <p className="text-dim">Showing {firstResult}–{lastResult} of {filteredMedicines.length} medicines</p>
            </div>
          </div>

          {pageMedicines.length > 0 ? (
            <div className="pharmacy-grid">
              {pageMedicines.map(medicine => (
                <article className="pharmacy-card" key={medicine.id}>
                  <button className="pharmacy-image-button" onClick={() => setSelectedMedicine(medicine)}>
                    <img src={medicine.imageUrl} alt={medicine.name} loading="lazy" />
                    <span>View details</span>
                  </button>
                  <div className="pharmacy-card-content">
                    <div className="pharmacy-card-top">
                      <span className={`medicine-badge ${medicine.prescriptionType === 'Rx' ? 'rx' : ''}`}>
                        {medicine.prescriptionType}
                      </span>
                      <span className={medicine.stock < 10 ? 'stock-low' : 'stock-ok'}>
                        {medicine.stock ? `${medicine.stock} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <button className="pharmacy-title-button" onClick={() => setSelectedMedicine(medicine)}>
                      {medicine.name}
                    </button>
                    <p className="pharmacy-strength">{medicine.strength} · {medicine.dosageForm}</p>
                    <p className="pharmacy-category-label">{medicine.category}</p>
                    <div className="pharmacy-card-bottom">
                      <strong>{formatPrice(medicine.priceINR)}</strong>
                      <button className="btn btn-primary btn-sm" disabled={!medicine.stock}
                        onClick={() => dispatch(addToCart({ ...medicine, quantity: 1 }))}>
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="pharmacy-empty-state">
              <span>⌕</span>
              <h3>No medicines found</h3>
              <p>Try another search or choose a different category.</p>
              <button className="btn btn-ghost" onClick={() => {
                dispatch(setSearchText(''));
                dispatch(setSelectedCategory('All'));
              }}>Clear filters</button>
            </div>
          )}

          {filteredMedicines.length > 0 && (
            <div className="staff-pagination pharmacy-pagination">
              <span className="pharmacy-page-summary">Page {currentPage} of {pageCount}</span>
              <button className="btn btn-secondary" disabled={currentPage === 1}
                onClick={() => dispatch(setCurrentPage(currentPage - 1))}>Previous</button>
              {Array.from({ length: pageCount }, (_, index) => (
                <button key={index + 1} className={`pill-btn ${currentPage === index + 1 ? 'active' : ''}`}
                  aria-current={currentPage === index + 1 ? 'page' : undefined}
                  onClick={() => dispatch(setCurrentPage(index + 1))}>{index + 1}</button>
              ))}
              <button className="btn btn-secondary" disabled={currentPage === pageCount}
                onClick={() => dispatch(setCurrentPage(currentPage + 1))}>Next</button>
            </div>
          )}

          <p className="pharmacy-demo-note">Catalogue shown for demonstration. Please follow medicine labels and your clinician’s advice.</p>
        </div>
      </section>

      {selectedMedicine && <MedicineDetails medicine={selectedMedicine} close={() => setSelectedMedicine(null)} />}
      {cartIsOpen && <ShoppingCart items={pharmacy.cart} medicines={pharmacy.medicines} close={() => setCartIsOpen(false)} />}
    </main>
  );
}
