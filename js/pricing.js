"use strict";

function quote(zones, correction) {
  const count = zones.length;
  const discount = [0, 0, 1500, 3000][count];
  const subtotal = zones.reduce((sum, price) => sum + price, 0) + (count ? correction : 0);
  return { count, subtotal, discount, total: subtotal - discount };
}

function rubles(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0₽";
}
