// src/components/pms/QuarterlyReviewModal.jsx
// Re-exports QuarterlyReviewStudio in modal mode for backwards compatibility.

import React from 'react';
import QuarterlyReviewStudio from './QuarterlyReviewStudio';

export default function QuarterlyReviewModal(props) {
  return <QuarterlyReviewStudio {...props} inline={false} />;
}
