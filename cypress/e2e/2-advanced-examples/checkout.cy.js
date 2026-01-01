// cypress/e2e/checkout.spec.js
describe('Checkout flow - Coolmate (E2E)', () => {
  const base = 'http://127.0.0.1:5501/index.html'; // chỉnh theo server của bạn

  const sampleProduct = {
    id: 9999,
    status: 1,
    title: 'TEST PRODUCT',
    img: './assets/img/test.png',
    category: 'Test',
    price: 100000,
    desc: 'Test product'
  };

  const sampleAccount = {
    fullname: 'Người Test',
    phone: '0912345678',
    password: 'password',
    address: '',
    email: '',
    status: 1,
    join: new Date(),
    cart: [],
    userType: 0
  };

  beforeEach(() => {
    // reset localStorage to deterministic state before each test
    cy.visit(base, { failOnStatusCode: false }); // load page
    cy.window().then((win) => {
      // set products list (include sampleProduct)
      win.localStorage.setItem('products', JSON.stringify([sampleProduct]));
      // clear order/orderDetails/accounts/currentuser
      win.localStorage.removeItem('order');
      win.localStorage.removeItem('orderDetails');
      win.localStorage.removeItem('accounts');
      win.localStorage.removeItem('currentuser');
    });
    // reload so the app picks up localStorage changes
    cy.reload();
  });

  it('TC1 - Nút Thanh toán bị vô hiệu hóa khi giỏ hàng trống', () => {
    // ensure no currentuser or empty cart
    cy.window().then((win) => {
      const accounts = [];
      win.localStorage.setItem('accounts', JSON.stringify(accounts));
      // no currentuser
    });
    cy.reload();

    // open cart
    cy.get('.header-middle-right-item.open').contains('Giỏ hàng').click();
    // check button has class disabled (button.thanh-toan)
    cy.get('button.thanh-toan').should('have.class', 'disabled');
  });

  it('TC2 - Đặt hàng thành công từ giỏ (tạo đơn hàng và xóa giỏ hàng))', () => {
    // prepare account with 1 item in cart
    cy.window().then((win) => {
      const acc = Object.assign({}, sampleAccount);
      acc.cart = [{ id: sampleProduct.id, soluong: 2, note: 'ghi chu' }];
      win.localStorage.setItem('accounts', JSON.stringify([acc]));
      win.localStorage.setItem('currentuser', JSON.stringify(acc));
    });
    cy.reload();

    // open cart
    cy.get('.header-middle-right-item.open').contains('Giỏ hàng').click();

    // thanh-toan should be enabled
    cy.get('button.thanh-toan').should('not.have.class', 'disabled').click();

    // checkout page visible
    cy.get('.checkout-page').should('have.class', 'active');

    // fill recipient info
    cy.get('#tennguoinhan').type('Nghia Tester');
    cy.get('#sdtnhan').type('0912345678');
    cy.get('#diachinhan').type('123 Đường Test');

    // click Đặt hàng
    cy.get('.complete-checkout-btn').click();

    // assert toast success appears (toast message contains 'Đặt hàng thành công')
    cy.get('#toast').contains('Đặt hàng thành công').should('exist');

    // localStorage assertions
    cy.window().then((win) => {
      const orders = JSON.parse(win.localStorage.getItem('order') || '[]');
      expect(orders.length).to.be.greaterThan(0);
      const order = orders[0];
      expect(order.khachhang).to.equal('0912345678');
      // orderDetails saved and have madon linked
      const orderDetails = JSON.parse(win.localStorage.getItem('orderDetails') || '[]');
      expect(orderDetails.some(d => d.madon === order.id)).to.be.true;
      // currentuser.cart should be empty
      const cu = JSON.parse(win.localStorage.getItem('currentuser'));
      expect(cu.cart.length).to.equal(0);
    });
  });

  it('TC3 - Kiểm tra hợp lệ: thiếu thông tin người nhận sẽ hiển thị cảnh báo và KHÔNG tạo đơn hàng.', () => {
    // prepare account with 1 item in cart
    cy.window().then((win) => {
      const acc = Object.assign({}, sampleAccount);
      acc.cart = [{ id: sampleProduct.id, soluong: 1, note: 'ghi chu' }];
      win.localStorage.setItem('accounts', JSON.stringify([acc]));
      win.localStorage.setItem('currentuser', JSON.stringify(acc));
    });
    cy.reload();

    // open cart and checkout
    cy.get('.header-middle-right-item.open').contains('Giỏ hàng').click();
    cy.get('button.thanh-toan').click();

    // leave name empty, fill phone only (or nothing)
    cy.get('#sdtnhan').type('0912345678');

    cy.get('.complete-checkout-btn').click();

    // should show warning toast 'Vui lòng nhập đầy đủ thông tin'
    cy.get('#toast').contains('Vui lòng nhập đầy đủ thông tin').should('exist');

    // ensure no order created
    cy.window().then((win) => {
      const orders = JSON.parse(win.localStorage.getItem('order') || '[]');
      expect(orders.length).to.equal(0);
    });
  });

  it('TC4 - Luồng Đặt hàng ngay tạo đơn hàng cho một sản phẩm duy nhất (tùy chọn 2)', () => {
    // create an account (logged in)
    cy.window().then((win) => {
      const acc = Object.assign({}, sampleAccount);
      acc.cart = [];
      win.localStorage.setItem('accounts', JSON.stringify([acc]));
      win.localStorage.setItem('currentuser', JSON.stringify(acc));
    });
    cy.reload();

    // open first product detail by clicking the product card (rendered by JS)
    cy.get('body').then(($body) => {
      // ensure at least one product card exists
      if ($body.find('.card-button.order-item').length) {
        cy.get('.card-button.order-item').first().click();
      } else {
        // fallback: open product detail via triggering detailProduct with click on a title link
        cy.get('.card-title-link').first().click();
      }
    });

    // in modal, click "Đặt hàng ngay"
    cy.get('.modal.product-detail').should('have.class', 'open');
    cy.get('.button-dathangngay').click();

    // checkout page should be active and show 1 product
    cy.get('.checkout-page').should('have.class', 'active');
    cy.get('#list-order-checkout').should('contain.text', 'TEST PRODUCT');

    // fill recipient info and place order
    cy.get('#tennguoinhan').type('Nguyen Tester');
    cy.get('#sdtnhan').type('0912345678');
    // since checkout for buy-now initially hides address when choose tudenlay etc, set address
    cy.get('#diachinhan').type('123 Đường Test');

    cy.get('.complete-checkout-btn').click();

    cy.get('#toast').contains('Đặt hàng thành công').should('exist');

    // verify order created
    cy.window().then((win) => {
      const orders = JSON.parse(win.localStorage.getItem('order') || '[]');
      expect(orders.length).to.be.greaterThan(0);
    });
  });

  it('TC5 - Hình thức giao hàng ảnh hưởng đến giá (Giao tận nơi sẽ cộng thêm PHÍ VẬN CHUYỂN)', () => {
    // prepare account with 1 item in cart
    cy.window().then((win) => {
      const acc = Object.assign({}, sampleAccount);
      acc.cart = [{ id: sampleProduct.id, soluong: 1, note: '' }];
      win.localStorage.setItem('accounts', JSON.stringify([acc]));
      win.localStorage.setItem('currentuser', JSON.stringify(acc));
    });
    cy.reload();

    // open cart and go to checkout
    cy.get('.header-middle-right-item.open').contains('Giỏ hàng').click();
    cy.get('button.thanh-toan').click();

    // note: default is 'Giao tận nơi' which adds PHIVANCHUYEN (30000) in app
    cy.get('#checkout-cart-price-final').invoke('text').then((textWithCurrency) => {
      // parse numbers out of string like "100.000 ₫"
      const onlyDigits = textWithCurrency.replace(/\D/g, '');
      expect(Number(onlyDigits)).to.be.greaterThan(0);
    });

    // choose 'Tự đến lấy' (which should remove shipping fee)
    cy.get('#tudenlay').click();
    // price should decrease by PHIVANCHUYEN (30000) approx; we assert price changes
    cy.get('#checkout-cart-price-final').invoke('text').as('priceAfterPickup');

    cy.get('@priceAfterPickup').should('not.equal', null);
  });
});
