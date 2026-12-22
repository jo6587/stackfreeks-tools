/* Vultr Cloud Compute (Regular Performance) list prices, USD per month before tax.
   The only copy: every calculator that suggests a Vultr plan reads this file.
   Source: https://api.vultr.com/v2/plans?type=vc2
   When a price changes: edit here, update `checked`, bump ?v= in the pages. */
window.SF_VULTR = {
  checked: '2026-12-23',
  plans: [
    { ram: 1,  cpu: 1,  storage: 25,   price: 5 },
    { ram: 2,  cpu: 1,  storage: 55,   price: 10 },
    { ram: 2,  cpu: 2,  storage: 65,   price: 15 },
    { ram: 4,  cpu: 2,  storage: 80,   price: 20 },
    { ram: 8,  cpu: 4,  storage: 160,  price: 40 },
    { ram: 16, cpu: 6,  storage: 320,  price: 80 },
    { ram: 32, cpu: 8,  storage: 640,  price: 160 },
    { ram: 64, cpu: 16, storage: 1280, price: 320 },
    { ram: 96, cpu: 24, storage: 1600, price: 640 }
  ],
  // Smallest plan that covers every need, or null. Never a plan that is too small.
  pick: function (ram, cpu, storage) {
    return this.plans.find(function (p) {
      return p.ram >= ram && p.cpu >= (cpu || 1) && p.storage >= (storage || 0);
    }) || null;
  },
  label: function (p) {
    var ko = document.documentElement.lang === 'ko';
    if (!p) return ko ? '맞는 플랜이 없습니다. 가장 큰 플랜은 96 GB, 24 vCPU입니다. 서버를 나누세요.'
      : 'No single plan is big enough: the largest has 96 GB and 24 vCPU. Split the load across servers.';
    return p.ram + ' GB Cloud Compute (' + p.cpu + ' vCPU, $' + p.price + (ko ? '/월, ' + this.checked + ' 확인)' : '/mo, checked ' + this.checked + ')');
  }
};
