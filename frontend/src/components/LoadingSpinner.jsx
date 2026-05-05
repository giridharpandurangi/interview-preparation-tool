import React from 'react';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="spinner-center">
      <div className="spinner spinner-lg" />
      <span>{message}</span>
    </div>
  );
}
