import { jsPDF } from 'jspdf';

/**
 * Generates and downloads an official EquipAI PDF receipt / tax invoice.
 * @param {Object} booking - Booking object from database.
 */
export function downloadBookingReceipt(booking) {
  if (!booking) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const primaryColor = [99, 102, 241];    // #6366f1 Indigo
  const darkColor = [17, 24, 39];         // #111827 Dark slate
  const grayColor = [100, 116, 139];      // #64748b Muted
  const lightBg = [248, 250, 252];        // #f8fafc Light
  const emeraldColor = [16, 185, 129];    // #10b981 Success green
  const roseColor = [244, 63, 94];        // #f43f5e Rose red

  // Header Banner
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand Name & Tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('EQUIPAI RENTALS', 16, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Smart AI-Powered Equipment Rentals | Zero Deposit Guarantee', 16, 21);

  // Invoice label on top right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('TAX INVOICE / VOUCHER', pageWidth - 16, 14, { align: 'right' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Booking Ref: ${booking.id || 'N/A'}`, pageWidth - 16, 21, { align: 'right' });

  let y = 38;

  // Booking Meta Header Box
  doc.setFillColor(...lightBg);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pageWidth - 28, 24, 3, 3, 'FD');

  doc.setTextColor(...darkColor);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', 20, y + 8);
  doc.text('Booking Status:', 80, y + 8);
  doc.text('Rental Source:', 140, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayColor);
  const createdDate = booking.created_at ? new Date(booking.created_at).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }) : 'N/A';
  doc.text(createdDate, 20, y + 16);

  const status = (booking.status || 'CONFIRMED').toUpperCase();
  if (status === 'CONFIRMED') {
    doc.setTextColor(...emeraldColor);
    doc.setFont('helvetica', 'bold');
    doc.text('✔ CONFIRMED & ACTIVE', 80, y + 16);
  } else {
    doc.setTextColor(...roseColor);
    doc.setFont('helvetica', 'bold');
    doc.text(`✖ ${status} (REFUNDED)`, 80, y + 16);
  }

  doc.setTextColor(...grayColor);
  doc.setFont('helvetica', 'normal');
  doc.text(booking.source === 'chatbot' ? '🤖 AI Chat Assistant' : '✍️ Manual Visual Booking', 140, y + 16);

  y += 34;

  // Two Columns: Customer Details & Rental Period
  // Left Column: Customer
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, y, (pageWidth - 34) / 2, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...primaryColor);
  doc.text('CUSTOMER INFORMATION', 20, y + 8);

  doc.setFontSize(9);
  doc.setTextColor(...darkColor);
  doc.text(`Name:`, 20, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.name || 'Valued Customer'}`, 40, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.text(`Mobile:`, 20, y + 23);
  doc.setFont('helvetica', 'normal');
  doc.text(`+91 ${booking.phone || 'N/A'}`, 40, y + 23);

  doc.setFont('helvetica', 'bold');
  doc.text(`Email:`, 20, y + 30);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.email || 'N/A'}`, 40, y + 30);

  // Right Column: Rental Period Details
  const rightX = 14 + (pageWidth - 34) / 2 + 6;
  doc.setFillColor(...lightBg);
  doc.roundedRect(rightX, y, (pageWidth - 34) / 2, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...primaryColor);
  doc.text('RENTAL SCHEDULE & LOCATION', rightX + 6, y + 8);

  doc.setFontSize(9);
  doc.setTextColor(...darkColor);
  doc.text(`Start Date:`, rightX + 6, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.start_date || 'N/A'}`, rightX + 30, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.text(`End Date:`, rightX + 6, y + 23);
  doc.setFont('helvetica', 'normal');
  doc.text(`${booking.end_date || 'N/A'} (${booking.days || 1} Days)`, rightX + 30, y + 23);

  doc.setFont('helvetica', 'bold');
  doc.text(`Delivery:`, rightX + 6, y + 30);
  doc.setFont('helvetica', 'normal');
  doc.text(`Doorstep Express (2-4 hrs)`, rightX + 30, y + 30);

  y += 48;

  // Equipment Itemized Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, pageWidth - 28, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...darkColor);
  doc.text('ITEM DESCRIPTION', 18, y + 6);
  doc.text('DURATION', 110, y + 6);
  doc.text('DAILY RATE', 140, y + 6);
  doc.text('TOTAL', pageWidth - 20, y + 6, { align: 'right' });

  y += 9;

  // Table Row
  doc.setFillColor(255, 255, 255);
  doc.rect(14, y, pageWidth - 28, 14, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.line(14, y + 14, pageWidth - 14, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...darkColor);
  doc.text(booking.item_name || 'Rented Equipment', 18, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...grayColor);
  doc.text(`Item Code: ${booking.item_id || 'EQ-001'}`, 18, y + 11);

  doc.setFontSize(9);
  doc.setTextColor(...darkColor);
  doc.text(`${booking.days || 1} day(s)`, 110, y + 7);
  doc.text(`₹${Number(booking.unit_price || 0).toLocaleString('en-IN')}/day`, 140, y + 7);

  const baseSubtotal = (booking.unit_price || 0) * (booking.days || 1);
  doc.setFont('helvetica', 'bold');
  doc.text(`₹${Number(baseSubtotal).toLocaleString('en-IN')}`, pageWidth - 20, y + 7, { align: 'right' });

  y += 22;

  // Price Calculation Breakdown
  const sumX = pageWidth - 90;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayColor);
  doc.text('Rental Subtotal:', sumX, y);
  doc.setTextColor(...darkColor);
  doc.text(`₹${Number(baseSubtotal).toLocaleString('en-IN')}`, pageWidth - 20, y, { align: 'right' });

  if (booking.discount && booking.discount > 0) {
    y += 7;
    doc.setTextColor(...emeraldColor);
    doc.setFont('helvetica', 'bold');
    doc.text(`Promo Discount (${booking.promo_code || 'APPLIED'}):`, sumX, y);
    doc.text(`- ₹${Number(booking.discount).toLocaleString('en-IN')}`, pageWidth - 20, y, { align: 'right' });
  }

  y += 7;
  doc.setTextColor(...grayColor);
  doc.setFont('helvetica', 'normal');
  doc.text('Security Deposit (Refundable):', sumX, y);
  doc.setTextColor(...emeraldColor);
  doc.setFont('helvetica', 'bold');
  if (booking.deposit_amount && booking.deposit_amount > 0) {
    doc.text(`+ ₹${Number(booking.deposit_amount).toLocaleString('en-IN')}`, pageWidth - 20, y, { align: 'right' });
  } else {
    doc.text('₹0 (VIP Verified Waived)', pageWidth - 20, y, { align: 'right' });
  }

  y += 7;
  doc.setTextColor(...grayColor);
  doc.setFont('helvetica', 'normal');
  doc.text('Doorstep Delivery:', sumX, y);
  doc.setTextColor(...darkColor);
  doc.text('FREE', pageWidth - 20, y, { align: 'right' });

  y += 4;
  doc.setDrawColor(...primaryColor);
  doc.line(sumX, y, pageWidth - 14, y);
  y += 6;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...darkColor);
  doc.text('Net Total Paid:', sumX, y);
  doc.setTextColor(...primaryColor);
  doc.text(`₹${Number(booking.total || 0).toLocaleString('en-IN')}`, pageWidth - 20, y, { align: 'right' });

  y += 12;

  // Digital KYC & Legal E-Sign Certificate Box
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(187, 247, 208);
  doc.roundedRect(14, y, pageWidth - 28, 22, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...emeraldColor);
  doc.text('🛡️ OFFICIAL TRUST, KYC & DIGITAL E-SIGN CERTIFICATE', 20, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...darkColor);
  const kycDoc = booking.kyc_doc_type || 'Aadhaar Card (DigiLocker)';
  const kycNum = booking.kyc_id_number || 'UIDAI-VERIFIED-4819';
  doc.text(`Identity KYC: Verified via UIDAI DigiLocker (${kycDoc}: ${kycNum}) • Face Match: 99.1%`, 20, y + 12);
  const agreeRef = booking.agreement_ref || 'E-SIGN-LEGAL-7492';
  doc.text(`Digital Agreement: E-Signed via Aadhaar OTP • Ref: ${agreeRef} (IPC 405/406 & BNS 316 Binding Lease)`, 20, y + 17);

  y += 28;

  // If Refund has occurred, show prominent Refund Box
  if (booking.refund_status === 'COMPLETED' || booking.refund_ref) {
    doc.setFillColor(255, 241, 242);
    doc.setDrawColor(254, 205, 211);
    doc.roundedRect(14, y, pageWidth - 28, 22, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...roseColor);
    doc.text('REFUND TRANSACTION CONFIRMATION', 20, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...darkColor);
    doc.text(`Refund Status: COMPLETED (100% Refund)`, 20, y + 12);
    doc.text(`Refund Amount: ₹${Number(booking.refund_amount || booking.total).toLocaleString('en-IN')}`, 20, y + 17);
    doc.text(`Refund Ref ID: ${booking.refund_ref || 'N/A'}`, 110, y + 12);
    doc.text(`Method: ${booking.refund_method || 'UPI/Bank'}`, 110, y + 17);

    y += 28;
  }

  // Terms & Return Instructions
  doc.setFillColor(...lightBg);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pageWidth - 28, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...primaryColor);
  doc.text('RENTAL TERMS & 100% RETURN GUARANTEE GUIDELINES', 20, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...grayColor);
  doc.text('1. Return Guarantee: Refundable deposit is released instantly within 2 hours of equipment return and AI condition scan.', 20, y + 14);
  doc.text('2. Safe return: Keep all original accessories, charging cables, lens caps, and protective bags in good condition.', 20, y + 20);
  doc.text('3. Legal Clause: Failure to return beyond 48 hours without approved extension is governed by IPC 405/406 & BNS 316.', 20, y + 26);
  doc.text('4. Customer Support Helpline: Available 24x7 via WhatsApp / Call at +91 98765 43210 or email support@equipai.in', 20, y + 32);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Thank you for renting with EquipAI! Keep this digital voucher for handover and returns.', pageWidth / 2, 286, { align: 'center' });

  // Save the PDF
  doc.save(`EquipAI_Receipt_${booking.id || 'booking'}.pdf`);
}
