import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useDisclosure, Button } from '@chakra-ui/react';
import { Icon } from '@iconify/react/dist/iconify.js';

import Product from '../services/Product';
import { usePermissions } from '../services/permissions';
import { PRODUCT_SPECS, STOCK_OPTIONS, getProductImages } from '../utils/product';
import Loading from '../hooks/Loading';
import Graph from '../hooks/Graph';
import Confirmation from '../hooks/Confirmation';
import DisabledWithTooltip from '../components/DisabledWithTooltip';
import ProductGallery from '../components/products/ProductGallery';
import ProductFormDialog from '../components/products/ProductFormDialog';
import ProductGraphDialog from '../components/products/ProductGraphDialog';

import '../styles/product.css';

const MAX_RATING = 5;

function ShowProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = usePermissions();
  const product = useSelector((state) => state.product.singleProduct);
  const [fetchedId, setFetchedId] = useState(null);

  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
  const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
  const { isOpen: isGraphOpen, onOpen: onGraphOpen, onClose: onGraphClose } = useDisclosure();

  const { handleGetSingleProduct, handleDeleteProduct } = Product();

  useEffect(() => {
    let active = true;
    handleGetSingleProduct(id).then(() => active && setFetchedId(id));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleConfirmDelete = async () => {
    onDeleteClose();
    await handleDeleteProduct(id);
    navigate(-1);
  };

  const handleSaved = () => {
    onEditClose();
    handleGetSingleProduct(id);
  };

  // The store may still hold the previously opened product until this one arrives
  if (product?._id !== id) {
    if (fetchedId !== id) return <Loading />;
    return (
      <div className='AppRightContainer ShowProductContainer'>
        <p>This product could not be loaded. It may have been deleted.</p>
        <Button alignSelf='flex-start' onClick={() => navigate('/products')}>Back to products</Button>
      </div>
    );
  }

  const graph = product.graph || [];
  const graphPoints = Math.max(0, ...graph.map((series) => series.data.length));
  // Graphs saved before flow values were added only have numbered points
  const flow = product.graphAxis?.data?.length ? product.graphAxis : null;
  const graphRows = Array.from({ length: graphPoints }, (_, i) => {
    const row = { x: flow ? flow.data[i] : i + 1 };
    graph.forEach((series, line) => {
      row[`line${line}`] = series.data[i];
    });
    return row;
  });

  const stock = STOCK_OPTIONS.find((o) => o.value === product.stockStatus)?.label || 'Not set';
  const days = product.deliveryDays;
  const delivery = days == null ? 'Not set' : `${days} ${days === 1 ? 'day' : 'days'}`;
  const specs = PRODUCT_SPECS.filter((spec) => String(product[spec.key] ?? '').trim());

  return (
    <div className='AppRightContainer ShowProductContainer'>
      <div className='ShowProductActions'>
        <Button size='sm' variant='ghost' leftIcon={<Icon icon='mdi:arrow-left' />} onClick={() => navigate(-1)}>
          Back
        </Button>
        <div>
          <DisabledWithTooltip isDisabled={!isAdmin}>
            <Button size='sm' variant='outline' isDisabled={!isAdmin} leftIcon={<Icon icon='mdi:pencil-outline' />} onClick={onEditOpen}>
              Edit
            </Button>
          </DisabledWithTooltip>
          <DisabledWithTooltip isDisabled={!isAdmin}>
            <Button size='sm' colorScheme='red' isDisabled={!isAdmin} leftIcon={<Icon icon='fluent:delete-28-regular' />} onClick={onDeleteOpen}>
              Delete
            </Button>
          </DisabledWithTooltip>
        </div>
      </div>

      <div className='ShowProductGrid'>
        <div className='ShowProductColumn'>
          <h1 className='ShowProductTitle'>{product.name}</h1>
          <ProductGallery key={product._id} images={getProductImages(product)} name={product.name} />
        </div>

        <div className='ShowProductColumn'>
          <div className='ShowProductBar'>Model : <b>{product.partNo}</b></div>
          <div className='ShowProductBarRow'>
            <div className={`ShowProductBar ${product.stockStatus === 'out of stock' ? 'OutOfStock' : ''}`}>
              Stock : <b>{stock}</b>
            </div>
            <div className='ShowProductBar'>Delivery : <b>{delivery}</b></div>
          </div>
          <div className='ShowProductBar'>
            Rating : <b>{product.rating == null ? 'Not rated' : `${product.rating} / ${MAX_RATING}`}</b>
            {product.rating != null && <Stars rating={product.rating} />}
          </div>

          <div className='ShowProductSpecs'>
            <h2>Specification</h2>
            <dl>
              <dt>Model</dt>
              <dd>{product.partNo}</dd>
              {specs.map((spec) => (
                <React.Fragment key={spec.key}>
                  <dt>{spec.label}</dt>
                  <dd>{product[spec.key]}</dd>
                </React.Fragment>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {product.description && (
        <section className='ShowProductSection'>
          <h2>Description</h2>
          <p>{product.description}</p>
        </section>
      )}

      {(graphRows.length > 0 || isAdmin) && (
        <section className='ShowProductSection'>
          <h2>Pressure drop graph</h2>
          {graphRows.length > 0 ? (
            <div className='ShowProductGraph'>
              <Graph
                data={graphRows}
                series={graph.map((series, line) => ({ key: `line${line}`, name: series.name }))}
                xKey='x'
                xType={flow ? 'number' : 'category'}
                xLabel={flow ? flow.name : 'Data Point'}
                yLabel='Pressure Drop'
              />
            </div>
          ) : (
            <p>No graph data yet.</p>
          )}
          {isAdmin && (
            <Button mt={4} size='sm' onClick={onGraphOpen} colorScheme='teal'>
              Edit / Add Graph Data
            </Button>
          )}
        </section>
      )}

      {isGraphOpen && <ProductGraphDialog product={product} onClose={onGraphClose} />}

      {isEditOpen && (
        <ProductFormDialog title={`Edit ${product.name}`} product={product} onClose={onEditClose} onSaved={handleSaved} />
      )}

      <Confirmation isOpen={isDeleteOpen} onClose={onDeleteClose} onConfirm={handleConfirmDelete} />
    </div>
  );
}

/** Five stars, filled up to the rating (4.5 fills half of the last one). */
const Stars = ({ rating }) => (
  <span className='ShowProductStars' aria-hidden='true'>
    ★★★★★
    <span style={{ width: `${(rating / MAX_RATING) * 100}%` }}>★★★★★</span>
  </span>
);

export default ShowProduct;
