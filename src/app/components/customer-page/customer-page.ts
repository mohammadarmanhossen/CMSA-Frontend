import { AsyncPipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Observable } from 'rxjs';
import { Customer } from '../../../type';
import { CustomerService } from '../../services/customer.service';


@Component({
  selector: 'app-customer-page',
  templateUrl: './customer-page.html',
  imports: [FormsModule, AsyncPipe],
})
export class CustomerComponent implements OnInit {
  customers$!: Observable<Customer[]>;
  selectedCustomer?: Customer;
  totalAmount: number = 0;

  newCustomer: Partial<Customer> = { name: '', email: '', address: '', phone_number: '', amount: 0 };
  editCustomerModel: Partial<Customer> = {};

  constructor(private customerService: CustomerService) { }

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers() {
    this.customers$ = this.customerService.getCustomers();
    this.customers$.subscribe(customers => {
      this.totalAmount = customers.reduce((sum, c) => sum + Number(c.amount), 0);
    })
  }



  addCustomer() {
    const payload = { ...this.newCustomer };
    if (!payload.name) return alert('Name required');
    if (!payload.email) return alert('Email required');
    if (!payload.phone_number) return alert('Phone Number required');
    if (!payload.amount) return alert('Amount Number required');
    if (!payload.address) return alert('Address required');


    this.customerService.createCustomer(payload).subscribe({
      next: () => {
        this.newCustomer = { name: '', email: '', address: '', phone_number: '', amount: 0 };
        this.loadCustomers();
      },
      error: (err) => {
        console.error(err);
        alert('Failed to add customer');
      },
    });
  }

  openEdit(c: Customer) {
    this.editCustomerModel = { ...c };
  }

  updateCustomer() {
    if (!this.editCustomerModel.id) return;
    const id = this.editCustomerModel.id;
    this.customerService.updateCustomer(id, this.editCustomerModel).subscribe({
      next: () => this.loadCustomers(),
      error: (err) => {
        console.error(err);
        alert('Failed to update customer');
      },
    });
  }

  openInfo(c: Customer) {
    this.selectedCustomer = c;
  }
  deleteCustomer(id: number) {
    if (!confirm('Are you sure to delete this customer?')) return;
    this.customerService.deleteCustomer(id).subscribe({
      next: () => this.loadCustomers(),
      error: (err) => {
        console.error(err);
        alert('Failed to delete customer');
      },
    });
  }



exportCustomerPDF(customer: Customer) {
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let startY = 60;
  const lineHeight = 35;

  // Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.setFillColor(33, 150, 243); 
  doc.rect(0, 20, pageWidth, 40, 'F');
  doc.text('Customer Info', pageWidth / 2, 50, { align: 'center' });

  // Info Box
  doc.setFillColor(245, 245, 245);
  doc.setDrawColor(200, 200, 200);
  doc.rect(margin, startY - 10, pageWidth - 2 * margin, 200, 'F');

  // Labels
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(33, 33, 33);
  const labels = ['ID', 'Name', 'Email', 'Phone','amount', 'Address', 'Created At'];
  labels.forEach((label, index) => {
    doc.text(`${label}:`, margin + 10, startY + index * lineHeight);
  });

  // Data
  doc.setFont('helvetica', 'normal');
  doc.text(customer.id.toString(), margin + 90, startY);
  doc.text(customer.name, margin + 90, startY + lineHeight);
  doc.text(customer.email, margin + 90, startY + lineHeight * 2);
  doc.text(customer.phone_number, margin + 90, startY + lineHeight * 3);
  doc.text(customer.amount.toString(),  margin + 90, startY + lineHeight * 3);


  // Address with wrap
  const addressLines = doc.splitTextToSize(customer.address, pageWidth - margin * 2 - 90);
  doc.text(addressLines, margin + 90, startY + lineHeight * 4);

  doc.text(customer.created_at || '', margin + 90, startY + lineHeight * 4 + addressLines.length * lineHeight);

  // Optional: line separator at bottom
  const bottomY = startY + lineHeight * 4 + addressLines.length * lineHeight + 20;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.line(margin, bottomY, pageWidth - margin, bottomY);

  // Save PDF
  doc.save(`customer_${customer.id}.pdf`);
}





exportAllCustomersPDF() {
  this.customers$.subscribe((customers) => {
    const doc = new jsPDF('p', 'pt', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let startY = 60;
    const rowHeight = 45;

    // Column positions & widths
    const col = {
      id: { x: margin, width: 30 },
      name: { x: margin + 40, width: 120 },
      email: { x: margin + 170, width: 130 },
      phone: { x: margin + 310, width: 80 },
      amount: { x: margin + 400, width: 60 }
    };

    // Title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('All Customers', pageWidth / 2, 30, { align: 'center' });

    // Header
    doc.setFontSize(12);
    doc.setFillColor(50, 50, 50);
    doc.setTextColor(255, 255, 255);
    doc.rect(margin, startY - rowHeight + 5, pageWidth - 2 * margin, rowHeight, 'F');

    doc.text('ID', col.id.x, startY);
    doc.text('Name', col.name.x, startY);
    doc.text('Email', col.email.x, startY);
    doc.text('Phone', col.phone.x, startY);
    doc.text('Amount', col.amount.x, startY);

    startY += rowHeight;
    doc.setTextColor(0, 0, 0);

    // Table Body with wrap
    customers.forEach((c, index) => {
      if (startY > 750) {
        doc.addPage();
        startY = 60;
      }

      // Zebra stripe
      if (index % 2 === 0) {
        doc.setFillColor(230, 230, 230);
        doc.rect(margin, startY - 18, pageWidth - 2 * margin, rowHeight, 'F');
      }

      // Auto-wrap text
      doc.text(c.id.toString(), col.id.x, startY);
      doc.text(doc.splitTextToSize(c.name, col.name.width), col.name.x, startY);
      doc.text(doc.splitTextToSize(c.email, col.email.width), col.email.x, startY);
      doc.text(doc.splitTextToSize(c.phone_number, col.phone.width), col.phone.x, startY);
      doc.text(c.amount.toString(), col.amount.x, startY);

      startY += rowHeight;
    });

    // Total Amount
    const totalAmount = customers.reduce((sum, c) => sum + Number(c.amount), 0);

    if (startY > 750) {
      doc.addPage();
      startY = 60;
    }

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 150);
    doc.rect(margin, startY - 15, pageWidth - 2 * margin, rowHeight, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(`Total Amount: ${totalAmount}`, margin + 5, startY);

    doc.save('all_customers.pdf');
  });
}


  exportInfoModalToPDF() {
    if (!this.selectedCustomer) return;
    const element = document.getElementById('customerInfoModalContent');
    if (!element) return;

    html2canvas(element).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const doc = new jsPDF();
      const imgProps = doc.getImageProperties(imgData);
      const pdfWidth = doc.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      doc.save(`customer_${this.selectedCustomer?.id}.pdf`);
    });
  }
}
