"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer id="contact" className="bg-[#063970] text-white py-8 mt-0">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Top Section */}
        <div className="flex flex-col md:flex-row items-center justify-between border-b border-gray-600 pb-8">
          <h2 className="text-3xl md:text-4xl font-bold text-center md:text-left">
            Take{" "}
            <span className="text-orange-500 font-extrabold">Price Prediction</span>{" "}
            Automation From Vision To Value
          </h2>

          <Link
            href="/assessment"
            className="mt-6 md:mt-0 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-6 rounded-full transition-all"
          >
            Start Forcast →
          </Link>
        </div>

        {/* Footer Links Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 mt-10">
          {/* Company Section */}
          <div>
            <h3 className="text-lg font-semibold text-orange-500 mb-4">Company</h3>
            <ul className="space-y-2 text-gray-200">
              <li><Link href="#">About Us</Link></li>
              <li><Link href="#">Contact Us</Link></li>
              <li><Link href="#">Privacy Policy</Link></li>
              <li><Link href="#">Terms and Conditions</Link></li>
            </ul>
          </div>

          {/* Connection Details */}
          <div>
            <h3 className="text-lg font-semibold text-orange-500 mb-4">Connection Details</h3>
            <ul className="space-y-2 text-gray-200">
              <li>Email - chirag8056.in@gmail.com</li>
              <li>LinkedIn - chiragGoyal</li>
              <li>GitHub - student-chiraggoyal</li>
              <li>Instagram - @chirag8056.in</li>
            </ul>
          </div>

          {/* Solutions */}
          <div>
            <h3 className="text-lg font-semibold text-orange-500 mb-4">Solutions</h3>
            <ul className="space-y-2 text-gray-200">
              <li>Modification</li>
              <li>OCR API Solutions</li>
              <li>AI & ML Solutions</li>
              <li>NLP Solutions</li>
            </ul>
          </div>

          {/* Products */}
          <div>
            <h3 className="text-lg font-semibold text-orange-500 mb-4">Products</h3>
            <ul className="space-y-2 text-gray-200">
              <li>Chatbot</li>
              <li>Live Chat</li>
              <li>WhatsApp Business</li>
              <li>Account Reconciliation</li>
              <li>Digital eSign</li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="border-t border-gray-600 mt-6 pt-3 pb-3 text-center text-gray-300 text-sm">
          © 2025 RetailForcast. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
