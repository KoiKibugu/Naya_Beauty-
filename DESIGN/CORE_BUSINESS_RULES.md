# Core Business Rules — NAYA POS (v1)

1. Stock cannot be negative.
2. Sales are atomic transactions: sale + payment + stock movement all succeed or none.
3. Only Admins can modify historical sales and buying prices.
4. Cashiers can make sales and view their own sales.
5. Voiding a sale returns stock via a stock movement and records audit log.
6. Stock movements must record previous and new quantities.
7. Low-stock is determined by comparing `quantity` to `min_stock`.
8. Profit calculations use (selling_price - buying_price) × quantity per line item.
9. Products with sales history cannot be hard-deleted; use soft-deactivate instead.
10. Receipt numbers must be sequential and unique.
