import { Link } from 'react-router-dom';
import { TERMS_VERSION } from '../lib/terms.js';

const S = ({ n, title, children }) => (
  <section className="terms-sec" id={`s${n}`}>
    <h2>{n}. {title}</h2>
    {children}
  </section>
);

// Purchase & Payment Terms. DRAFT: written in plain language, modelled on how instalment retailers set out their terms.
// Every figure marked [to confirm] is a business decision; have a Nigerian lawyer review the whole page before launch.
export default function Terms() {
  return (
    <div className="wrap guide terms-page">
      <header className="guide-head">
        <p className="eyebrow">Legal</p>
        <h1>Purchase &amp; Payment Terms</h1>
        <p className="muted">Version {TERMS_VERSION}. These Terms apply to every order you place on TerraVoltix.</p>
        <p className="terms-draft"><strong>Draft for review.</strong> Items marked [to confirm] are still being finalised and will be fixed before launch.</p>
      </header>

      <nav className="terms-toc" aria-label="Contents">
        {['Who we are', 'Orders and payment', 'Vendor payment links', 'Delivery and receipt', 'Cancellations and refunds', 'Monthly lease plans', 'Missed payments', 'Ownership until fully paid', 'Default and recovery', 'Settling early', 'Energy as a service', 'Rent', 'Power control and recovery', 'Energy as a service', 'Rent', 'Power control and recovery (energy as a service and rent)', 'Liability', 'Complaints and disputes', 'Your information', 'Changes to these Terms'].map((t, i) => (
          <a key={t} href={`#s${i + 1}`}>{i + 1}. {t}</a>
        ))}
      </nav>

      <S n={1} title="Who we are">
        <p>TerraVoltix is a marketplace. Vendors list solar and energy products and packages, and you buy from them through us. We take your payment, hold it while the order moves along, and pay the vendor when the order is delivered. &ldquo;Vendor&rdquo; means the seller of the goods. &ldquo;You&rdquo; means the customer placing the order.</p>
      </S>

      <S n={2} title="Orders and payment">
        <ul>
          <li>You pay through Paystack. We never see or store your card details.</li>
          <li>Before you pay you see the full amount: the items, a service charge where one applies, and the delivery fee for your address. That is all you pay for a Buy order. There are no hidden extras.</li>
          <li>Prices come from the vendor&apos;s live listing when you pay. If a price or the stock changes before you pay, you will see the updated total first and nothing is taken until you confirm it.</li>
          <li>An order starts once your payment is confirmed. We then send it to the vendor to accept.</li>
        </ul>
      </S>

      <S n={3} title="Vendor payment links">
        <p>When you ask a vendor for something you built or picked, the vendor can accept it and send you a payment link. You then see the final price with delivery and pay it like any other order. The link stays open for 48 hours. After that it expires and you may send a new request. Accepting a request does not charge you; only your payment does.</p>
      </S>

      <S n={4} title="Delivery and receipt">
        <ul>
          <li>Each order shows an expected delivery time for your address. It is an estimate, not a guarantee, and can change with road, weather or security conditions.</li>
          <li>Check your items when they arrive and confirm receipt on your order, or tell us straight away if something is wrong. If you neither confirm nor raise a problem within the period shown on your order, the order is treated as received.</li>
          <li>Delivery is within the state of the vendor only (Lagos or Abuja for now).</li>
        </ul>
      </S>

      <S n={5} title="Cancellations and refunds">
        <ul>
          <li>If the vendor declines your order, or cannot supply it, you are refunded in full, including the delivery fee and service charge.</li>
          <li>You can cancel an order you have paid for until the vendor accepts it, and receive a full refund. After the vendor accepts, tell us as soon as possible and we will review it with the vendor. [to confirm: cancellation charge after acceptance]</li>
          <li>If goods arrive damaged, wrong or not as described, report it within the period shown on your order and we will help get it replaced or refunded.</li>
          <li>Approved refunds go back to the payment method you used. We aim to review a request within 2 working days and to start the refund within 10 working days of approval.</li>
        </ul>
      </S>

      <S n={6} title="Monthly lease plans">
        <p>Some packages can be bought on a monthly lease plan, where you own the equipment after the last payment. This section and sections 7 to 10 apply to lease plans. Energy as a service and rent are different: they are covered in sections 11 to 13, and the supplier keeps ownership.</p>
        <ul>
          <li>You pay a deposit and the delivery fee up front, by card. Then you pay equal monthly instalments for the number of months you choose. The plan price, the deposit, the instalment and the number of months are shown to you before you agree, and do not change during the plan. There is no separate service charge on a lease plan.</li>
          <li>Paystack keeps the card you pay the deposit with, and we charge each instalment to it automatically. You agree to this with a separate tick box before you pay. You must keep that card valid and funded. If you pay an instalment by link with a different card, that card becomes the saved one.</li>
          <li>Delivery follows your deposit and the vendor&apos;s acceptance, like any other order. Your first instalment falls due 30 days after delivery, then on the same day each month. If the vendor cannot supply the order, your deposit and delivery fee are refunded and no instalments start.</li>
          <li>We send a reminder 3 days before each instalment and a receipt after it.</li>
        </ul>
      </S>

      <S n={7} title="Missed payments">
        <ul>
          <li>If an instalment is not collected on its due date, we tell you and try your card again 1, 3, 7 and 14 days later, at most once a day. You can also pay at any time by the &ldquo;Pay now&rdquo; button on your plan page, with the same or another card. You have a grace period of <strong>7 days</strong> after the due date to pay without any charge. [to confirm]</li>
          <li>If it is still unpaid after the grace period, a late fee of <strong>5% of that instalment</strong> is added, once for that missed instalment. It is not charged again on the same instalment and does not grow. [to confirm]</li>
          <li>A missed instalment stays due until it is paid. Paying an instalment never cancels an earlier one that is still due.</li>
          <li>We may pause delivery of undelivered items while an instalment is overdue.</li>
        </ul>
      </S>

      <S n={8} title="Ownership until fully paid">
        <p>On a monthly plan the equipment stays the property of the vendor (or of TerraVoltix on its behalf) until the very last instalment and any fees are paid. Ownership then passes to you. Until then you must look after the equipment, keep it at the delivery address, and not sell, lend, pledge or modify it without our written consent.</p>
      </S>

      <S n={9} title="Default and recovery">
        <ul>
          <li>If an instalment is more than <strong>30 days</strong> overdue, you are in default. We will send you a written notice first. [to confirm]</li>
          <li>After that notice you must make the equipment available for collection within 48 hours of our request. We may recover reasonable collection costs that we actually incur (staff, travel, transport, handling).</li>
          <li>Returning the equipment does not cancel what you owe. Once collected, we hold it for 30 days so you can still settle and take it back. After that it may be resold, and you will have at least 24 hours to respond to a binding resale offer.</li>
          <li>From any resale we deduct what you owe and our reasonable costs. If money is left, we refund it to you. If there is a shortfall it remains payable by you, unless we agree to waive it.</li>
          <li>Hiding, selling or refusing to hand over equipment after a valid demand may be treated as a criminal offence. A missed payment on its own is not.</li>
        </ul>
      </S>

      <S n={10} title="Settling early">
        <p>You may pay off the remaining instalments at any time. The plan price is fixed, so settling early does not reduce it unless the vendor&apos;s offer says so. When everything is paid, ownership passes to you.</p>
      </S>

      <S n={11} title="Energy as a service">
        <p>Energy as a service is for business customers. You do not buy the equipment: you pay a monthly fee for the energy it supplies.</p>
        <ul>
          <li><strong>Ownership.</strong> The equipment is owned by the supplier (the company named on your contract) for the whole contract and afterwards. It never becomes yours unless the supplier agrees in writing to sell it to you, for example at the end of the contract.</li>
          <li><strong>What you pay today.</strong> The set-up (installation) fee if the supplier charges it up front, a refundable security deposit (normally one month&apos;s fee), and delivery. There is no separate service charge. [to confirm]</li>
          <li><strong>Monthly fee.</strong> The same amount each month for the length of the contract. It covers the equipment, its servicing and the platform fee. Your first fee falls due 30 days after delivery. We take it automatically from the card you pay with today. You agree to this with a separate tick box.</li>
          <li><strong>Servicing and faults.</strong> The supplier installs, services, maintains and repairs the equipment at their own cost. Damage caused by misuse, or by moving the equipment without permission, is the exception and may be charged to you. [to confirm]</li>
          <li><strong>Your duties.</strong> Give the supplier access to inspect and service the equipment, do not move, modify, lend or sell it, and tell the supplier at once about a fault, theft or damage.</li>
          <li><strong>Security deposit.</strong> We hold it for the whole contract and refund it when every payment has been made. It earns no interest. If you default, we may first use it towards what you owe and the supplier&apos;s reasonable costs, and refund the rest. [to confirm]</li>
          <li><strong>End of the contract.</strong> When the last fee is paid, the supplier will agree with you whether the equipment is returned, the contract renewed, or the equipment bought out at its then value.</li>
        </ul>
      </S>

      <S n={12} title="Rent">
        <p>Rent is a fixed-term hire of equipment from a supplier. You are given the equipment and look after it.</p>
        <ul>
          <li><strong>Ownership.</strong> The equipment belongs to the supplier. You are only allowed to use it. It never becomes yours through paying rent.</li>
          <li><strong>What you pay today.</strong> A refundable security deposit (normally one month&apos;s rent) and delivery. There is no separate service charge. [to confirm]</li>
          <li><strong>Monthly rent and term.</strong> The same rent each month for the fixed term shown to you before you pay (normally 6 months). The first rent falls due 30 days after delivery and is taken automatically from the card you pay with today, with your separate consent.</li>
          <li><strong>You maintain it.</strong> Unlike energy as a service, you are responsible for looking after the equipment, for its routine servicing, and for the cost of any fault, repair or damage, however it happens, while it is with you. You must use a competent technician and keep the equipment in working order.</li>
          <li><strong>Loss, theft and damage.</strong> You pay for the repair, or the replacement value if it is lost, stolen or beyond repair. Rent stays due until you have reported it to the supplier and settled the cost. [to confirm]</li>
          <li><strong>Ending early.</strong> You may not end the rental before the term is over without the supplier&apos;s agreement, and the remaining rent stays due. At the end you return the equipment in good working order (fair wear and tear excepted), unless the supplier agrees to renew it.</li>
          <li><strong>Security deposit.</strong> Held by us and refunded when the term is paid up and the equipment is returned in good order. We may use it towards unpaid rent and the cost of repairing damage, and refund the rest. [to confirm]</li>
        </ul>
      </S>

      <S n={13} title="Power control and recovery (energy as a service and rent)">
        <p>Because the equipment belongs to the supplier, the supplier&apos;s meter or switch may control your supply. <strong>No payment, no power.</strong></p>
        <ul>
          <li><strong>Power off.</strong> If a monthly payment has not been received by the end of its due date, the supply may be switched off from the following day. It is switched back on as soon as the overdue payment is confirmed. You can pay at any time with the &ldquo;Pay now&rdquo; button on your plan page, with any card.</li>
          <li><strong>Late fee.</strong> If the payment is still unpaid after <strong>7 days</strong>, a one-time late fee of <strong>5% of that payment</strong> is added. [to confirm]</li>
          <li><strong>Recovery.</strong> If a payment is more than <strong>7 days</strong> overdue, the supplier may, after telling you: for a company or other single customer, <strong>collect the equipment</strong>; for a shared site such as a plaza, market or estate, <strong>disconnect the supply</strong>. You must give access for this. We may recover reasonable collection costs. [to confirm]</li>
          <li><strong>Settling afterwards.</strong> If you pay everything overdue (including the late fee) before the equipment is collected or the supply disconnected, your plan returns to good standing and your supply is restored. Collecting or disconnecting does not cancel what you owe.</li>
          <li><strong>Errors and disputes.</strong> If the supply is switched off by mistake, or you dispute a payment, tell us straight away. We can restore your supply for up to 48 hours while we look into it.</li>
          <li><strong>Shared sites.</strong> At a plaza or similar site, the person or company named on the contract is responsible for all payments, including for tenants they supply.</li>
        </ul>
      </S>

      <S n={14} title="Liability">
        <p>Our responsibility for any one order is limited to the price you paid for the affected items. We are not liable for indirect losses such as lost income or loss of use. Nothing here limits liability that the law does not allow us to limit, including for fraud or gross negligence. Manufacturer warranties on products stay with the manufacturer and vendor; we will help you claim them.</p>
      </S>

      <S n={15} title="Complaints and disputes">
        <p>Contact us first and we will try to settle the matter within 30 days. If we cannot, either side may refer it to mediation or arbitration under the Arbitration and Mediation Act 2023. You keep the right to complain to the Federal Competition and Consumer Protection Commission (FCCPC). Nigerian law governs these Terms.</p>
      </S>

      <S n={16} title="Your information">
        <p>We use your details to process your order, deliver it, take payments, send you notices and keep our records. We share what a vendor and the delivery partner need to fulfil your order. We keep a record of the Terms version you accepted with each order.</p>
      </S>

      <S n={17} title="Changes to these Terms">
        <p>If we change these Terms in a way that matters, we will give you at least 30 days&apos; notice, and the version in force when you placed an order continues to apply to that order. Each order records the version you accepted.</p>
      </S>

      <p className="muted"><Link to="/">Back to TerraVoltix</Link></p>
    </div>
  );
}
