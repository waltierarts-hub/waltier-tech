import React from 'react';
import { BRAND_ASSETS } from '../data/mockData';
import { ShieldCheck, Layers, Truck, Mail, HelpCircle, FileText, Copyright } from 'lucide-react';

interface InfoPageProps {
  view: string;
}

function PolicySection({
  title,
  icon: Icon,
  paragraphs,
  listItems,
}: {
  title: string;
  icon: any;
  paragraphs?: string[];
  listItems?: string[];
}) {
  return (
    <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-6">
      <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3">
        <Icon className="w-5 h-5 text-[#FF1838]" />
        <h3 className="font-display font-bold text-base text-[#F5F3F3] uppercase tracking-wider">{title}</h3>
      </div>
      {paragraphs?.map((p, i) => (
        <p key={i} className="text-sm text-[#B8B4B8] leading-relaxed">
          {p}
        </p>
      ))}
      {listItems?.length && (
        <ul className="space-y-3 pt-1">
          {listItems.map((item, i) => (
            <li key={i} className="flex gap-2 text-sm text-[#B8B4B8] leading-relaxed">
              <span className="text-[#FF1838] shrink-0 mt-0.5">•</span>
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const InfoPageView: React.FC<InfoPageProps> = ({ view }) => {
  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* ====================== ABOUT ====================== */}
        {view === 'about' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
                OUR CRAFT &amp; STORY
              </span>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F5F3F3]">
                About <span className="text-[#FF1838]">WALTIER</span>
              </h1>
            </div>
            <p className="text-sm sm:text-base text-[#B8B4B8] leading-relaxed">
              Born in India for collectors who refuse flimsy glossy prints, WALTIER Poster Company produces museum-grade 300 GSM anime wall art, razor-sharp monochrome manga panels, ready-to-hang gallery frames, and bespoke custom prints.
            </p>
            <div className="rounded-3xl overflow-hidden border border-white/[0.08] h-64 sm:h-80 relative">
              <img
                src={BRAND_ASSETS.darkRoomGallery}
                alt="WALTIER Studio Gallery Wall"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-transparent" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: Layers, title: '300 GSM Cardstock', desc: 'Ultra-thick archival stock that stays flat and vivid for 10+ years.' },
                { icon: ShieldCheck, title: 'Anti-Glare Matte', desc: 'Engineered to look crisp even under intense crimson or RGB room lighting.' },
                { icon: Truck, title: 'Crush-Proof Tubes', desc: 'Dispatched via Shiprocket Express across India in 3–5 business days.' },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="p-5 rounded-2xl bg-[#0E0E14] border border-white/[0.08] space-y-2">
                    <Icon className="w-5 h-5 text-[#FF1838]" />
                    <h3 className="font-display font-bold text-sm text-[#F5F3F3]">{item.title}</h3>
                    <p className="text-xs text-[#A5A1A5] leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ====================== CONTACT ====================== */}
        {view === 'contact' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">SUPPORT</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              Contact WALTIER Studio
            </h1>
            <p className="text-sm text-[#A5A1A5]">
              Questions about an order, Shiprocket AWB tracking, or bulk custom studio framing? Our collector care desk responds within 4 hours.
            </p>
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-3 text-sm text-[#A5A1A5]">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#FF1838]" />
                <span>
                  Email: <strong className="text-[#F5F3F3]">support@waltier.in</strong>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <HelpCircle className="w-4 h-4 text-[#FF1838]" />
                <span>
                  WhatsApp Desk: <strong className="font-mono-num text-[#F5F3F3]">+91 (800) 555-WALTIER</strong>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Layers className="w-4 h-4 text-[#FF1838]" />
                <span>Operating Hours: Monday – Saturday, 10:00 AM – 7:00 PM IST</span>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-[#FF1838]" />
                <span>Studio HQ: Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038</span>
              </div>
            </div>
          </div>
        )}

        {/* ====================== FAQ ====================== */}
        {view === 'faq' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">HELP CENTER</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              Frequently Asked Questions
            </h1>
            <div className="space-y-4 pt-2">
              {[
                {
                  q: 'What cardstock weight do WALTIER posters use?',
                  a: 'Every print uses heavyweight 300 GSM archival art card with anti-glare UV matte lamination so deep blacks stay rich without reflections.',
                },
                {
                  q: 'How do posters arrive without creases?',
                  a: 'Unframed prints are wrapped in archival tissue and sealed inside rigid double-walled spiral tubes. Framed pieces ship flat with reinforced EVA corner guards.',
                },
                {
                  q: 'What if my parcel arrives damaged?',
                  a: 'Send a quick unboxing photo to support@waltier.in within 48 hours of delivery and we ship a 100% free replacement immediately.',
                },
              ].map((item, i) => (
                <div key={i} className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl space-y-2">
                  <h3 className="font-display font-bold text-sm text-[#F5F3F3]">{item.q}</h3>
                  <p className="text-xs text-[#A5A1A5] leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====================== SHIPPING POLICY ====================== */}
        {view === 'shipping-policy' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">LOGISTICS</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">Shipping Policy</h1>
            <p className="text-sm text-[#B8B4B8] leading-relaxed">
              WALTIER ships all orders across India using Shiprocket Express air partners (Bluedart, Delhivery, Xpressbees). Every order is quality-checked and packed in crush-proof spiral tubes before dispatch.
            </p>

            <PolicySection
              title="Dispatch &amp; Delivery"
              icon={Truck}
              paragraphs={[
                'Orders are dispatched within 24–48 hours of payment confirmation.',
                'Metro city deliveries typically arrive in 3–5 business days; non-metro locations may take 5–8 business days.',
                'Free shipping is applied automatically at checkout once your order crosses the configured free-shipping threshold.',
              ]}
            />

            <PolicySection
              title="Shipping Charges"
              icon={ShieldCheck}
              listItems={[
                '₹79 standard pan-India shipping for orders below the free-shipping threshold.',
                'Framed art and poster bundles are shipped with additional corner protection at no extra cost.',
                'Shipping charges are calculated and shown on the checkout page before payment.',
              ]}
            />

            <PolicySection
              title="Tracking Your Order"
              icon={Layers}
              paragraphs={[
                'Every shipped order receives a Shiprocket AWB (Air Waybill) number. You can track it on the Track Order page or via the tracking link in your order confirmation email.',
                'If tracking does not update within 48 hours of dispatch, contact support@waltier.in with your order ID.',
              ]}
            />
          </div>
        )}

        {/* ====================== RETURN & REPLACEMENT ====================== */}
        {view === 'return-policy' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">REPLACEMENT GUARANTEE</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              Return &amp; Replacement Policy
            </h1>
            <p className="text-sm text-[#B8B4B8] leading-relaxed">
              Every WALTIER edition is printed to order, so we cannot accept returns for change of mind. However, if your print or frame arrives damaged, we replace it 100% free of cost.
            </p>

            <PolicySection
              title="Eligible for Replacement"
              icon={ShieldCheck}
              listItems={[
                'Prints or frames damaged during transit (dents, tears, cracked acrylic, bent corners).',
                'Wrong item or incorrect size/finish delivered compared to your order.',
                'Manufacturing defects such as misprints, colour shifts, or smudges.',
              ]}
            />

            <PolicySection
              title="Not Eligible"
              icon={Mail}
              listItems={[
                'Change of mind or buyer’s remorse (all prints are made-to-order).',
                'Orders reported more than 48 hours after delivery.',
                'Damage caused after delivery (improper handling, framing, moisture, sunlight).',
              ]}
            />

            <PolicySection
              title="How to Request"
              icon={HelpCircle}
              paragraphs={[
                'Email support@waltier.in within 48 hours of delivery with your order ID and clear photos of the damaged item and packaging.',
                'Our team reviews claims within 1–2 business days and ships a replacement at no extra cost if approved.',
                'Return shipping for damaged items is covered by WALTIER; we arrange pickup from your address.',
              ]}
            />
          </div>
        )}

        {/* ====================== PRIVACY POLICY ====================== */}
        {view === 'privacy-policy' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">PRIVACY</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">Privacy Policy</h1>
            <p className="text-sm text-[#B8B4B8] leading-relaxed">
              WALTIER respects your privacy. This policy explains what information we collect, how we use it, and how we protect it when you shop at waltier.in.
            </p>

            <PolicySection
              title="Information We Collect"
              icon={FileText}
              listItems={[
                'Name, email, phone number, and shipping address provided during checkout or account creation.',
                'Order details, payment method (tokenised only), and order history.',
                'Custom artwork images you upload through the Custom Poster Builder for print fulfillment.',
              ]}
            />

            <PolicySection
              title="How We Use It"
              icon={ShieldCheck}
              listItems={[
                'To process and ship your orders and send order confirmations.',
                'To communicate shipping updates, delivery tracking, and replacement claims.',
                'To improve our products, website experience, and customer support.',
              ]}
            />

            <PolicySection
              title="Payment Security"
              icon={Layers}
              paragraphs={[
                'All digital payments are processed through PCI-DSS Level 1 Razorpay gateways. WALTIER never stores your full card details.',
                'Cash on Delivery (COD) is available for qualifying orders across India.',
              ]}
            />

            <PolicySection
              title="Your Rights"
              icon={Mail}
              paragraphs={[
                'You can access, update, or delete your personal data by contacting privacy@waltier.in.',
                'Custom artwork uploaded by you is used strictly to fulfill your print order and is not shared with third parties.',
              ]}
            />
          </div>
        )}

        {/* ====================== TERMS OF SERVICE ====================== */}
        {view === 'terms' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">LEGAL</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">Terms of Service</h1>
            <p className="text-sm text-[#B8B4B8] leading-relaxed">
              These Terms of Service govern your use of waltier.in and any purchase from WALTIER Poster Company India. By placing an order, you agree to these terms.
            </p>

            <PolicySection
              title="Orders &amp; Payments"
              icon={Truck}
              listItems={[
                'All prices are in Indian Rupees (₹) and include applicable taxes where charged.',
                'Payment can be made via Razorpay (UPI, GPay, cards, netbanking) or Cash on Delivery.',
                'An order is confirmed only after successful payment authorisation.',
              ]}
            />

            <PolicySection
              title="Printed-to-Order"
              icon={ShieldCheck}
              paragraphs={[
                'Every WALTIER print is produced after your order is placed. Because items are made-to-order, we cannot cancel or modify an order once it has entered production.',
                'Colours may vary slightly from screen to print depending on your display calibration.',
              ]}
            />

            <PolicySection
              title="User Conduct"
              icon={Layers}
              listItems={[
                'You must be at least 13 years old to use waltier.in.',
                'Do not upload offensive, illegal, or third-party copyrighted artwork to the Custom Poster Builder.',
                'WALTIER reserves the right to refuse or cancel any order at its discretion.',
              ]}
            />

            <PolicySection
              title="Limitation of Liability"
              icon={Mail}
              paragraphs={[
                'WALTIER is not liable for delivery delays caused by courier partners, weather, or circumstances beyond our control.',
                'Our liability is limited to replacing damaged or incorrect items within the terms of our Return &amp; Replacement Policy.',
              ]}
            />
          </div>
        )}

        {/* ====================== COPYRIGHT & TAKEDOWN ====================== */}
        {view === 'copyright' && (
          <div className="space-y-6">
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">DMCA</span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              Copyright &amp; Takedown Policy
            </h1>
            <p className="text-sm text-[#B8B4B8] leading-relaxed">
              WALTIER respects the intellectual property rights of creators and expects the same from its customers. This policy explains how we handle copyright infringement claims.
            </p>

            <PolicySection
              title="WALTIER Content"
              icon={Copyright}
              paragraphs={[
                'All original artwork, photography, designs, and text on waltier.in are owned by WALTIER Studio or its licensed contributors.',
                'You may not reproduce, distribute, or commercially exploit WALTIER content without written permission.',
              ]}
            />

            <PolicySection
              title="User-Uploaded Artwork"
              icon={Layers}
              paragraphs={[
                'By uploading artwork through the Custom Poster Builder, you confirm that you own the rights or have permission to print that image.',
                'WALTIER is not liable for copyright infringement arising from customer-submitted custom designs.',
              ]}
            />

            <PolicySection
              title="DMCA Takedown Notice"
              icon={Mail}
              listItems={[
                'If you believe any content on waltier.in infringes your copyright, email copyright@waltier.in.', 'Include: (1) description of the copyrighted work, (2) URL of the infringing material, (3) your contact details, (4) a statement of good-faith belief, and (5) your signature.', 'Our compliance team reviews valid notices within 24 hours and removes or disables access to infringing material as required by law.', 'Repeat infringers will have their accounts terminated.',
              ]}
            />
          </div>
        )}
      </div>
    </div>
  );
};
