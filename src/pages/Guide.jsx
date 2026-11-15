import { Link } from 'react-router-dom';
import { useShopPaths } from '../lib/shopBase.js';

const Steps = ({ items }) => (
  <ol className="guide-steps">
    {items.map(([title, body, list]) => (
      <li key={title}>
        <h3>{title}</h3>
        {body && <p>{body}</p>}
        {list && <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>}
      </li>
    ))}
  </ol>
);

const List = ({ items }) => <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>;

// The customer user guide. Plain text for now (Part A); later parts, for example for vendors and installers, can be added below.
export default function Guide() {
  const paths = useShopPaths();
  return (
    <div className="wrap guide">
      <header className="guide-head">
        <p className="eyebrow">User guide</p>
        <h1>TerraVoltix user guide</h1>
        <p className="lead">Your guide to using the TerraVoltix platform. Welcome to TerraVoltix, your starting point for understanding energy needs, exploring energy solutions, discovering products and connecting with energy professionals. This guide explains how to navigate the platform and make the most of its services.</p>
      </header>

      <nav className="guide-toc" aria-label="In this guide">
        <strong>Part A: Customer user guide</strong>
        <ol>
          <li><a href="#getting-started">Getting started</a></li>
          <li><a href="#needs">Understanding your energy needs</a></li>
          <li><a href="#products">Exploring energy products</a></li>
          <li><a href="#professionals">Finding energy professionals</a></li>
          <li><a href="#insights">Reading energy insights</a></li>
          <li><a href="#support">Getting support</a></li>
        </ol>
      </nav>

      <h2 className="guide-part">Part A: Customer user guide</h2>

      <section id="getting-started" aria-labelledby="g1">
        <h2 id="g1">1. Getting started</h2>
        <p>You can begin by exploring the TerraVoltix website and identifying the service that best matches your needs.</p>
        <p>The platform is organised around four key activities:</p>
        <ol>
          <li>Understand your energy needs.</li>
          <li>Discover and shop energy products.</li>
          <li>Find energy professionals.</li>
          <li>Make more informed energy decisions.</li>
        </ol>
        <p>You do not need to understand energy engineering to get started. The platform is designed to make the process easier to follow.</p>
      </section>

      <section id="needs" aria-labelledby="g2">
        <h2 id="g2">2. Understanding your energy needs</h2>
        <p>If you are considering solar or another energy solution, start with the energy assessment section. <Link to="/assess">Start an assessment</Link>.</p>
        <h3 className="guide-sub">How to complete an assessment</h3>
        <Steps items={[
          ['Step 1: Select your property or facility type', 'Choose the option that best describes your location, such as:', ['Residential property', 'Office', 'Retail shop', 'Restaurant or hospitality business', 'School or educational facility', 'Industrial or commercial facility']],
          ['Step 2: Add your electrical appliances', 'Select the appliances you currently use or intend to power. Examples include:', ['Refrigerators and freezers', 'Air conditioners', 'Fans', 'Televisions', 'Lighting', 'Computers and office equipment', 'Pumps and machinery', 'Internet equipment']],
          ['Step 3: Specify your energy priorities', 'Tell us what matters most to you. For example:', ['Keeping food and refrigerated products cold', 'Running air conditioners', 'Maintaining lighting', 'Keeping business operations running', 'Supporting essential equipment', 'Having longer backup hours']],
          ['Step 4: Indicate your budget', 'Provide your estimated budget if you have one. If you are unsure, select the available option indicating that you need guidance.'],
          ['Step 5: Submit your assessment', 'Review your information before submitting it.'],
          ['Step 6: Review your results', 'Where sufficient information is available, the platform may provide indicative system recommendations, estimated capacity requirements and suitable product options.'],
        ]} />
        <p className="notice">Your assessment is a planning guide, not a substitute for a professional site inspection or final engineering design.</p>
      </section>

      <section id="products" aria-labelledby="g3">
        <h2 id="g3">3. Exploring energy products</h2>
        <p>TerraVoltix helps users explore energy products and available solutions.</p>
        <h3 className="guide-sub">To browse products</h3>
        <ol>
          <li>Open the product marketplace. <Link to={paths.shop}>Go to the shop</Link>.</li>
          <li>Select a product category.</li>
          <li>Browse available listings.</li>
          <li>Open a product to review its specifications.</li>
          <li>Compare the information provided by sellers.</li>
          <li>Add to cart and proceed through the available purchasing process.</li>
        </ol>
        <h3 className="guide-sub">Before purchasing, review</h3>
        <List items={['Product specifications', 'Seller information', 'Price and applicable charges', 'Warranty terms, where provided', 'Delivery arrangements', 'Compatibility with your intended energy system']} />
        <p className="notice">Never assume that a product is suitable simply because it appears in a search result. Check its specifications against your actual requirements.</p>
      </section>

      <section id="professionals" aria-labelledby="g4">
        <h2 id="g4">4. Finding energy professionals</h2>
        <p>If you need installation, repairs, maintenance or technical support, use the professional directory. <Link to="/partners">Find energy professionals</Link>.</p>
        <h3 className="guide-sub">How to find a professional</h3>
        <ol>
          <li>Select Find Energy Professionals.</li>
          <li>Choose the service category you require.</li>
          <li>Filter by location where available.</li>
          <li>Review the provider&apos;s profile.</li>
          <li>Check their experience, credentials and portfolio information.</li>
          <li>Submit an enquiry or use the available contact option.</li>
        </ol>
        <p>Before engaging a professional, ask for a written quotation, scope of work, project timeline and warranty terms where applicable.</p>
      </section>

      <section id="insights" aria-labelledby="g5">
        <h2 id="g5">5. Reading energy insights</h2>
        <p>Visit the TerraVoltix <Link to="/blog">Insights</Link> section for educational content, buying guides and information about energy technologies. Topics may include:</p>
        <List items={['Solar energy', 'Batteries and energy storage', 'Alternative energy sources', 'Energy efficiency', 'Energy costs for businesses', 'Energy developments in Nigeria and Africa']} />
        <p>Use these resources to improve your understanding before making energy decisions.</p>
      </section>

      <section id="support" aria-labelledby="g6">
        <h2 id="g6">6. Getting support</h2>
        <p>If you encounter a problem while using the platform, contact TerraVoltix through the official support channels displayed on the website.</p>
        <p>When contacting support, provide:</p>
        <List items={['Your registered email address, if applicable', 'A brief explanation of the issue', 'The relevant product, assessment or enquiry reference, if available', 'A screenshot where helpful']} />
        <p className="notice">Do not send passwords, bank PINs or other confidential authentication details to anyone claiming to provide support.</p>
      </section>
    </div>
  );
}
