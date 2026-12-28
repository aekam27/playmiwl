import { month, plans, deposit, loans, principal } from './bills.mjs';
import { money, change } from './wallet.mjs';
export function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
export function button(text, handler, cls) {
  const b = el('button', text, cls);
  b.addEventListener('click', handler);
  return b;
}

const when = (n) => 'in ' + n + ' workday' + (n === 1 ? '' : 's');
const homeImage = (owned) => {
  const img = el('img');
  img.alt = '';
  img.src = 'art/wallet-home' + (owned ? '2' : '') + '.webp';
  return img;
};
function details(title, lines) {
  const fold = el('details');
  fold.append(el('summary', title));
  for (const line of lines) fold.append(el('p', line));
  return fold;
}
function stat(name, value) {
  const box = el('div');
  box.append(el('span', name), el('strong', value));
  return box;
}
export function billsPanel(w, body, { repaint, finance, payoff }) {
  const b = w.bills,
    plan = plans[b.plan];
  const summary = el('section', null, 'forecast');
  const housing = b.housingIn(month),
    living = b.daily * month;
  const short = w.monthNet < 0;
  const top = el('header');
  top.append(
    el('small', 'Next four weeks · 20 workdays'),
    el('strong', (short ? 'Shortfall ' : 'Surplus ') + money(Math.abs(w.monthNet)), short ? 'short' : ''),
  );
  const figures = el('section');
  figures.append(
    stat('Salary', money(w.salary * 4)),
    stat('Living costs', money(living)),
    stat(b.renting ? 'Rent' : 'Home EMI', money(housing)),
  );
  const bar = el('div', null, 'costBar');
  const total = Math.max(w.salary * 4, housing + living);
  for (const n of [living, housing]) {
    const item = el('i');
    item.style.width = (n * 100) / total + '%';
    bar.append(item);
  }
  summary.append(top, bar, figures);
  if (w.overdue)
    summary.append(
      el(
        'p',
        money(w.overdue) + ' already overdue. Forecast balance after arrears · ' + money(w.net + w.monthNet),
      ),
    );
  if (!w.city.career.done)
    summary.append(el('p', 'Estimate at your weekly rate. Opening stories pay on completion.'));
  body.append(summary);
  const housingCard = el('article', null, 'housingCard');
  const title = el('section');
  const kind = b.renting
    ? 'Harbour rental'
    : b.remaining
      ? 'Harbour House · Home loan'
      : b.term && w.overdue
        ? 'Harbour House · Instalments billed'
        : 'Harbour House · Paid off';
  title.append(el('small', kind));
  if (b.due) {
    title.append(el('strong', money(b.due) + (b.renting ? ' rent ' : ' EMI ') + when(b.dueIn)));
    title.append(
      el(
        'p',
        b.renting
          ? 'Rent is automatic every five days. Buying ends rent.'
          : b.billed + ' of ' + b.term.count + ' EMIs billed · ' + money(b.payoff) + ' principal left',
      ),
    );
  } else {
    title.append(el('strong', w.overdue ? 'No further EMIs' : 'No rent or EMIs'));
    title.append(
      el(
        'p',
        b.closed !== null ? 'Paid off early. Your home is yours.' : 'Your home office adds a planning day.',
      ),
    );
  }
  housingCard.append(homeImage(w.home), title);
  if (b.renting) {
    const offer = button('Compare loans', finance, 'walletLink');
    offer.id = 'compareLoans';
    housingCard.append(offer);
  } else if (b.remaining) {
    const settle = button('Early payoff', payoff, 'walletLink');
    settle.id = 'earlyPay';
    housingCard.append(settle);
  }
  body.append(housingCard);
  const heading = el('header', null, 'expenseHeading');
  heading.append(el('strong', 'Daily budget'), el('span', b.days + ' days billed'));
  body.append(heading);
  const picker = el('section', null, 'expensePlans');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Daily budget');
  plans.forEach((p, i) => {
    const choice = button('', () => {
      if (b.plan === i) return;
      w.budget(i);
      repaint();
      document.getElementById('plan-' + i).focus({ preventScroll: true });
    });
    choice.id = 'plan-' + i;
    choice.setAttribute('aria-pressed', i === b.plan);
    choice.append(el('span', p.title), el('strong', money(p.daily) + ' / day'), el('span', p.impact));
    picker.append(choice);
  });
  body.append(
    picker,
    el(
      'p',
      'Food ' +
        money(plan.food) +
        ' · Travel ' +
        money(plan.travel) +
        ' · Utilities ' +
        money(plan.utilities),
      'billHint',
    ),
    el(
      'p',
      'Changes apply to future days. Only the first week’s budget affects each project’s score.',
      'billHint',
    ),
  );
  if (b.last) {
    const l = b.last;
    body.append(
      el(
        'p',
        'Last bill · ' +
          l.source +
          ' · ' +
          l.span +
          ' day' +
          (l.span > 1 ? 's' : '') +
          ' · ' +
          money(l.living) +
          ' living' +
          (l.housing ? ' + ' + money(l.housing) + ' housing' : ''),
        'lastBill',
      ),
    );
  }
  body.append(
    details('When do I pay?', [
      'Bills apply only as you play. The shuttle pays for five days, each tech story for one and payroll for three. Opening projects settle once. A side delivery earns ₹6,000 and uses one day.',
      'Each paid career week covers five days. Getting fired adds ten unpaid job-search days at your selected budget. Rent or loan instalments still fall due.',
      'Bills are automatic. Unpaid balances come out of the next earnings before shopping. Accept a side delivery at an office to catch up. Savings, the house and upgrades stay yours.',
    ]),
  );
}
export function loanPanel(w, body, { choose, back }) {
  const b = w.bills;
  const overview = el('article', null, 'housingCard');
  const title = el('section');
  title.append(
    el('small', 'Harbour House · ' + money(principal + deposit)),
    el('strong', money(deposit) + ' down today'),
    el('p', money(principal) + ' borrowed · First EMI in 20 workdays. Rent ends today.'),
  );
  overview.append(homeImage(false), title);
  body.append(overview);
  const options = el('section', null, 'loanOffers');
  loans.forEach((term, i) => {
    const item = el('article');
    const interest = term.count * term.emi - principal;
    const net = w.salary * 4 - b.daily * month - term.emi;
    const select = button('Review ' + term.count + ' EMIs', () => choose(i), 'walletBuy');
    select.disabled = !w.canShop || !w.salary || w.balance < deposit;
    select.id = 'loan-' + i;
    item.append(
      el('small', i ? 'Less interest' : 'Lower EMI'),
      el('strong', money(term.emi) + ' / month'),
      el('p', term.count + ' payments · ' + money(interest) + ' interest'),
      el('p', 'Total with deposit ' + money(principal + deposit + interest)),
      el('b', change(net) + ' / month after bills', net < 0 ? 'short' : 'gain'),
      select,
    );
    options.append(item);
  });
  body.append(options);
  const warning = !w.salary
    ? 'A salary is required to take a new loan.'
    : w.overdue
      ? 'Clear unpaid bills before borrowing.'
      : w.balance < deposit
        ? 'Save another ' + money(deposit - w.balance) + ' for the deposit.'
        : !w.canShop
          ? 'Finish your trip to borrow.'
          : 'You’ll have ' + money(w.balance - deposit) + ' left after the deposit.';
  body.append(
    el('p', warning, 'lastBill'),
    el(
      'p',
      'Every four weeks, the EMI comes out automatically. Pay off the outstanding principal early to skip future interest. Unpaid bills carry forward.',
      'billHint',
    ),
    button('Back', back, 'walletLink'),
  );
}
export function repaymentPanel(w, body, { confirm, back, loan }) {
  const b = w.bills;
  const buying = loan !== null,
    term = buying ? loans[loan] : b.term;
  const amount = buying ? deposit : b.payoff;
  const after = w.balance - amount;
  const box = el('section', null, 'loanConfirm');
  const pay = button(buying ? 'Confirm home loan' : 'Confirm payoff', () => confirm(amount), 'walletBuy');
  pay.id = 'signContract';
  pay.disabled = !w.canShop || after < 0 || (buying && !w.salary);
  const net = 4 * w.salary - month * b.daily - (buying ? term.emi : 0);
  box.append(
    homeImage(true),
    el('small', buying ? 'Harbour House · Home loan' : 'Harbour House · Early payoff'),
    el('h3', (buying ? 'Put down ' : 'Pay off ') + money(amount) + '?'),
    el(
      'p',
      buying
        ? money(principal) +
            ' borrowed. ' +
            term.count +
            ' monthly EMIs of ' +
            money(term.emi) +
            ' start in 20 workdays. Total interest is ' +
            money(term.count * term.emi - principal) +
            '. Rent stops now.'
        : b.remaining + ' future EMIs cleared. You save ' + money(b.interestSaved) + ' in interest.',
    ),
    el('strong', after < 0 ? 'Save another ' + money(-after) : money(after) + ' left in your wallet'),
    el('p', change(net) + ' per four weeks after bills at this salary.', net < 0 ? 'short' : 'gain'),
  );
  const controls = el('div');
  controls.append(button('Cancel', back, 'walletLink'), pay);
  box.append(controls);
  body.append(box);
}
