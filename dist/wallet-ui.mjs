import { el, button, billsPanel, loanPanel, repaymentPanel } from './bills-ui.mjs';
import { week, deposit } from './bills.mjs';
import { home } from './house.mjs';
import { catalog, change, money, salary, deliveryFee } from './wallet.mjs';
const $ = (id) => document.getElementById(id);
const names = { home: 'Harbour House', car: 'Scarlet roadster', bike: 'Teal street bike' };
function payslips(m, body) {
  const w = m.wallet,
    t = m.tenure;
  function row(label, value, description, style) {
    const line = el('article', null, 'payLine');
    line.append(el('strong', label), el('b', value, style));
    if (description) line.append(el('span', description));
    body.append(line);
  }
  row('Career earnings', money(w.income), 'Spent on home and vehicles · ' + money(w.spent));
  const b = w.bills;
  row('Living costs', money(-b.expenses), b.days + ' days · Food, travel and utilities');
  if (b.fines) row('Police fines', money(-b.fines));
  if (b.outings) row('Nights out & personal expenses', money(-b.outings));
  if (b.rentTotal) row('Rent', money(-b.rentTotal));
  if (b.term)
    row(
      'Home loan',
      money(-b.loanTotal),
      b.billed + ' EMIs billed' + (b.closed !== null ? ' · Paid off early' : ''),
    );
  if (w.overdue) row('Outstanding bills', money(w.overdue), 'Included in the costs above.', 'loss');
  const employer = m.employment;
  for (const r of [...employer.history].reverse()) {
    if (r.kind === 'pay' && r.amount)
      row(r.title, change(r.amount), 'Negotiated increase on this payslip.', 'gain');
    if (r.kind !== 'work') continue;
    row(
      r.firmName + ' · Week ' + r.week,
      change(r.amount),
      (r.receipts
        ? money(r.receipts) + ' in sales − ' + money(r.wages) + ' team pay'
        : money(r.before) + ' salary') +
        (r.business?.weekly
          ? ' · ' +
            money(r.business.dividend) +
            ' dividend · ' +
            money(r.business.retained) +
            ' kept in Last Bus'
          : '') +
        (r.label ? ' · ' + r.label + ' · ' + change(r.bonus) : ''),
      r.amount >= 0 ? 'gain' : 'loss',
    );
  }
  if (!w.employed)
    row(
      'Employment ended',
      '₹0 / week',
      'Your savings and purchases stay with you. Open Job offers to find work.',
      'loss',
    );
  if (m.career.done && !t.final)
    row(
      t.title,
      change(t.chapter * t.rate),
      t.chapter + ' of 3 weeks paid at ' + money(t.rate) + ' each.',
      'gain',
    );
  const records = t.final ? [...t.records, t.final] : t.records;
  for (const r of [...records].reverse()) {
    const { before, next, bonus, delta, shared, fund } = r.pay;
    row(
      'Review ' + r.number + ' · ' + r.label,
      change(before * 3 + bonus),
      '3 × ' +
        money(before) +
        '   ·   Bonus ' +
        money(bonus) +
        (shared ? '   ·   ' + fund + ' ' + money(shared) : '') +
        '   ·   ' +
        (r.fired ? 'Salary stopped' : money(next) + '/week' + (delta ? ' (' + change(delta) + ')' : '')),
      'gain',
    );
  }
  if (w.previous) row('Earlier career earnings', change(w.previous));
  if (w.personalBonus)
    row('A bonus for one', change(w.personalBonus), 'Miwl took sole credit for the payroll release.');
  if (w.payroll) row('Payroll project', change(w.payroll));
  if (w.city.firstShift?.bonus) row('First morning · shuttle fix', change(w.city.firstShift.bonus));
  if (w.firstBonus) row('First promotion bonus', change(w.firstBonus));
  if (w.projectCount)
    row('Story projects', change(salary[0] * w.projectCount), w.projectCount + ' of 3 completed');
  if (w.deliveries)
    row('Side deliveries', change(w.deliveries * deliveryFee), w.deliveries + ' × ' + money(deliveryFee));
  if (w.purchases.length) {
    body.append(el('small', 'Purchases'));
    const levels = { home: 0, bike: 0, car: 0 };
    for (const id of w.purchases) {
      const item = catalog[id][levels[id]++];
      const financed = id === 'home' && b.term;
      row(
        item.name + (financed ? ' · Deposit' : ''),
        money(financed ? -deposit : -item.cost),
        id === 'home' ? 'Harbour Walk' : names[id],
      );
    }
  }
  const note = el('details');
  note.append(
    el('summary', 'How do I earn a raise?'),
    el(
      'p',
      'Keep a clean record and hit both review targets for a promotion or CEO renewal and a full week’s bonus. Hit one target and keep your role for a quarter-week bonus and a raise of 5% of base pay, up to 20%. If you pledge part of your bonus to the team, the payslip shows where it went. A demotion resets pay to the lower grade. Warnings and misconduct rule out a bonus.',
    ),
  );
  body.append(note);
}
export function walletUI({ getCity, pause }) {
  const dialog = $('walletDialog'),
    body = $('walletBody'),
    status = $('walletStatus');
  let page = 'shop',
    amount,
    risk;
  function transaction(w, loan, quote) {
    const ok = loan === null ? w.payOff(quote) : w.buy('home', 0, loan);
    draw(w.city);
    tab(
      'bills',
      ok
        ? loan === null
          ? 'Loan cleared. No more EMIs.'
          : 'Harbour House is yours. Your first EMI is in 20 workdays.'
        : 'Check your balance and try again.',
    );
    status.focus({ preventScroll: true });
  }
  function draw(m) {
    const w = m.wallet,
      balance = w.net;
    const flag = w.overdue ? 'debt' : !w.salary || w.monthNet < 0 ? 'risk' : '';
    if (amount === balance && risk === flag) return;
    amount = balance;
    risk = flag;
    const label = w.overdue ? money(w.overdue) + ' due' : money(amount);
    $('cashAmount').textContent = label;
    $('openWallet').dataset.risk = flag;
    $('openWallet').setAttribute('aria-label', 'Wallet and bills (B) · ' + label);
  }
  function route() {
    const m = getCity();
    if (!m || m.job || m.story.race || m.transition || m.office?.ride || m.story.floor || m.story.inHearing)
      return;
    if (m.office?.seated) m.leaveSeat(false);
    if (m.office) m.office.returning = true;
    m.pin = home;
    m.save();
    dialog.close();
  }
  function render(message = '', confirm = null) {
    const m = getCity(),
      w = m.wallet;
    const busy = !w.canShop;
    const slips = page === 'slips';
    const finance = () => tab('loans');
    const showBills = () => tab('bills');
    const billPage = !slips && page !== 'shop';
    $('walletCash').textContent = money(w.balance);
    $('walletSalary').textContent = money(w.salary);
    $('walletRole').textContent = m.employment.title + ' · ' + w.role;
    $('jobWallet').textContent = m.employment.founder
      ? m.employment.displaced
        ? 'Take back Last Bus →'
        : 'Last Bus · Growth & hiring →'
      : 'Job offers & startup →';
    $('showShop').setAttribute('aria-pressed', page === 'shop');
    $('showBills').setAttribute('aria-pressed', billPage);
    $('showBills').classList.toggle('attention', !!w.pressure);
    $('showSlips').setAttribute('aria-pressed', slips);
    status.textContent =
      message ||
      (w.pressure && !slips
        ? w.pressure
        : busy && !slips
          ? 'Finish your trip to shop.'
          : m.employment.away && !slips
            ? m.employment.hint
            : page === 'shop' && !m.review.ready && !m.review.done
              ? 'Earn ' +
                money(salary[0]) +
                ' per new story project and ' +
                money(deliveryFee) +
                ' per delivery.'
              : '');
    status.classList.toggle('warning', !message && !!w.pressure);
    body.replaceChildren();
    if (slips) return payslips(m, body);
    if (page === 'bills')
      return billsPanel(w, body, {
        repaint: () => {
          draw(m);
          render();
        },
        finance,
        payoff: () => tab('payoff'),
      });
    if (page === 'loans') return loanPanel(w, body, { choose: (i) => tab('loan' + i), back: showBills });
    if (billPage) {
      const loan = page === 'payoff' ? null : Number(page.slice(4));
      return repaymentPanel(w, body, {
        loan,
        back: loan === null ? showBills : finance,
        confirm: (quote) => transaction(w, loan, quote),
      });
    }
    for (const id of ['home', 'car', 'bike']) {
      const level = w.level[id],
        item = w.package(id),
        property = id === 'home';
      const shown = item ?? catalog[id].at(-1);
      const card = el('article', null, 'walletItem ' + id);
      const preview = el('img');
      preview.src = 'art/wallet-' + id + (level ? '2' : '') + '.webp';
      preview.alt = '';
      const text = el('section');
      text.append(
        el(
          'small',
          property
            ? w.home
              ? 'Your home'
              : 'Harbour Walk'
            : names[id] + ' · ' + (item ? 'Kit ' + (level + 1) + '/2' : 'Max level'),
        ),
        el('strong', shown.name),
      );
      const desc =
        property && w.home
          ? 'Sleep here, get ready and drive to work. Your home office adds a day to new work plans.'
          : shown.detail;
      const actions = el('div', null, 'walletActions');
      let focus;
      if (confirm === id && item) {
        card.classList.add('confirming');
        const after = w.balance - item.cost;
        const reserve = property ? week * w.bills.daily : w.bills.forecast(week);
        text.append(el('p', 'Spend ' + money(item.cost) + '? You’ll have ' + money(after) + ' left.'));
        if (after < reserve)
          text.append(el('p', 'Next five days cost ' + money(reserve) + ' before income.', 'short'));
        const cancel = button(
          'Cancel',
          () => {
            render();
            $('buy-' + id)?.focus({ preventScroll: true });
          },
          'walletLink',
        );
        const purchase = button(
          'Confirm',
          () => {
            const ok = w.buy(id, level);
            draw(m);
            render(
              ok
                ? property
                  ? 'Harbour House is yours. Step inside to call your rides.'
                  : shown.name + ' installed on your ' + names[id].toLowerCase() + '.'
                : 'Purchase unavailable. Check your balance and try again.',
            );
            dialog.scrollTop = 0;
            status.focus({ preventScroll: true });
          },
          'walletBuy',
        );
        purchase.id = 'confirmPurchase';
        actions.append(cancel, purchase);
        focus = cancel;
      } else {
        text.append(el('p', desc));
        if (property && !m.atHome) {
          const map = button(
            m.porchDoor === home ? 'At the door' : w.home ? 'Route home' : 'Set route',
            route,
            'walletLink',
          );
          map.id = 'findHome';
          map.disabled = busy || !!m.job || m.porchDoor === home || !!m.story.floor || !!m.story.inHearing;
          actions.append(map);
        }
        if (item) {
          const missing = item.cost - w.balance;
          const buy = button(
            (missing > 0 ? '' : property ? 'Buy · ' : 'Install · ') + money(item.cost),
            () => render('', id),
            'walletBuy',
          );
          buy.id = 'buy-' + id;
          buy.disabled = busy || missing > 0;
          buy.setAttribute(
            'aria-label',
            (property ? 'Buy ' : 'Install ') + item.name + ' for ' + money(item.cost),
          );
          actions.append(buy);
          if (property) {
            const credit = button('Loan from ' + money(deposit) + ' down', finance, 'walletLink loanLink');
            credit.id = 'homeLoan';
            text.append(credit);
          }
          if (missing > 0) {
            const meter = el('progress');
            meter.max = item.cost;
            meter.value = w.balance;
            meter.setAttribute('aria-label', 'Savings for ' + shown.name);
            const weeks = w.monthNet > 0 ? Math.ceil((missing * 4) / w.monthNet) : 0;
            actions.append(
              meter,
              el(
                'span',
                money(missing) +
                  ' to go' +
                  (m.career.done && weeks
                    ? ' · ' + weeks + ' wk' + (weeks > 1 ? 's' : '') + ' after bills'
                    : ''),
              ),
            );
          }
        } else actions.append(el('b', property ? '✓ Owned' : '✓ Installed'));
      }
      card.append(preview, text, actions);
      body.append(card);
      if (focus) focus.focus({ preventScroll: true });
    }
  }
  function tab(show, message = '') {
    page = show;
    render(message);
    dialog.scrollTop = 0;
  }
  $('showShop').addEventListener('click', () => tab('shop'));
  $('showSlips').addEventListener('click', () => tab('slips'));
  $('showBills').addEventListener('click', () => tab('bills'));
  status.tabIndex = -1;
  dialog.addEventListener('close', () => pause(false));
  function open(bills = false) {
    if (!getCity() || dialog.open) return;
    pause(true, false);
    tab(bills || getCity().wallet.overdue ? 'bills' : 'shop');
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  return { open, draw };
}
