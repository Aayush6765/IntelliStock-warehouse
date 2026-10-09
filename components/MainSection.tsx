"use client";

import Image from "next/image";
import Link from "next/link";

export default function MainSection() {
  return (
    <>
      <section className="relative w-full h-screen flex items-center justify-center bg-gradient-to-r from-blue-100 to-orange-100 overflow-hidden m-0 p-0">
        {/* Center container */}
        <div className="w-full max-w-7xl h-full flex flex-col md:flex-row items-center justify-center px-6 md:px-16">
          {/* Left Content */}
          <div className="flex-1 text-center md:text-left space-y-10">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-snug">
              <span className="bg-gradient-to-r from-indigo-700 to-fuchsia-900 bg-clip-text text-transparent">
                Retail
              </span>{" "}
              <span className="bg-gradient-to-r from-blue-900 via-orange-500 to-red-800 bg-clip-text text-transparent">
                Forecast
              </span>{" "}
              Prediction Tool
            </h1>

            <p className="text-gray-700 text-lg max-w-md mx-auto md:mx-0">
              Predict your retail trends and product performance using
              AI-powered insights. Get real-time analytics and actionable
              business forecasts with ease.
            </p>

            <Link
              href="/assessment"
              className="inline-block bg-rose-400 hover:bg-orange-600 text-white font-semibold py-3 px-6 rounded-md transition-all"
            >
              Start Forecast
            </Link>
          </div>

          {/* Right Image */}
          <div className="flex-1 mt-10 md:mt-0 flex justify-center items-center">
            <Image
              src="/myimage.png"
              alt="Retail Forecast Illustration"
              width={550}
              height={550}
              className="object-contain max-w-full h-auto"
              priority
            />
          </div>
        </div>
      </section>

      <section id="why-tool" className="py-20 bg-gray-50">
        <div className="text-center mb-10 px-6">
          <h2 className="text-3xl md:text-4xl font-bold text-orange-600">
            Why Use Our Prediction Tool?
          </h2>
          <p className="mt-4 text-gray-600 max-w-2xl mx-auto text-center">
            Our system transforms business data into actionable insights, giving
            you early awareness and accurate forecasts — without needing complex
            setups.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto px-6">
          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              Instant Results
            </h3>
            <p className="text-gray-600">
              Get predictions in seconds based on your input data.
            </p>
          </div>

          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              Data-Driven Insights
            </h3>
            <p className="text-gray-600">
              Make informed decisions using AI-powered trend analysis.
            </p>
          </div>

          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              Real-Time Forecasts
            </h3>
            <p className="text-gray-600">
              Access up-to-date analytics for smarter planning.
            </p>
          </div>

          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              Mobile Friendly
            </h3>
            <p className="text-gray-600">
              Use the tool seamlessly from any device, anywhere.
            </p>
          </div>

          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              Privacy First
            </h3>
            <p className="text-gray-600">
              We don’t store your business data — your privacy is safe.
            </p>
          </div>

          <div className="bg-gray-200 p-6 rounded-xl shadow-sm text-center hover:shadow-md transition-all">
            <h3 className="text-lg font-bold mb-2 text-gray-900">
              AI-Powered Accuracy
            </h3>
            <p className="text-gray-600">
              Built on proven AI models for reliable forecasting.
            </p>
          </div>
        </div>
      </section>
      <section id="how-it-works" className="bg-blue-50 py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          {/* Heading */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              How does{" "}
              <span className="text-orange-500">Retail Forcast Prediction</span>{" "}
              Tool Work?
            </h2>
            <p className="text-gray-700 mt-4">
              Our AI maps your lifestyle data to clinical features like glucose,
              insulin, and BMI — without needing lab reports.
            </p>
          </div>

          {/* Content Row */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-12">
            {/* Left Image */}
            <div className="flex-1 flex justify-center">
              <Image
                src="/my image.png" // change this to your actual image name
                alt="AI Lifestyle Analysis"
                width={500}
                height={400}
                className="object-contain"
              />
            </div>

            {/* Right Text */}
            <div className="flex-1">
              <ul className="space-y-4 text-gray-700 text-lg">
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  Answer questions about your lifestyle: sleep, activity, diet,
                  hydration, and stress.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  Model maps your answers to clinical indicators.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  Predicts diabetes risk using AI with high accuracy.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  Compare inferred values vs recommended norms.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  Get personalized lifestyle recommendations.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  100% lifestyle-data-driven — no lab tests needed.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
      <section id="faq" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-8 md:px-16">
          {/* Section Title */}
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            <span className="bg-gradient-to-r from-pink-700 via-orange-600 to-red-600 bg-clip-text text-transparent">
              Frequently Asked Questions
            </span>
          </h2>

          {/* FAQ Items */}
          <div className="space-y-6">
            {/* Question 1 */}
            <div className="bg-gradient-to-r from-blue-200 via-gray-200 to-orange-200 p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">
                What is this tool and how does it work?
              </h3>
              <p className="text-gray-700 mt-2">
                It’s a quiz-based diabetes prediction system powered by machine
                learning.
              </p>
            </div>

            {/* Question 2 */}
            <div className="bg-gradient-to-r from-blue-200 via-gray-200 to-orange-200 p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">
                Do I need medical test reports?
              </h3>
              <p className="text-gray-700 mt-2">
                No. It works entirely on lifestyle-based questions.
              </p>
            </div>

            {/* Question 3 */}
            <div className="bg-gradient-to-r from-blue-200 via-gray-200 to-orange-200 p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">
                Is this suitable for everyone?
              </h3>
              <p className="text-gray-700 mt-2">
                Yes — especially for those without regular lab access.
              </p>
            </div>

            {/* Question 4 */}
            <div className="bg-gradient-to-r from-blue-200 via-gray-200 to-orange-200 p-6 rounded-xl shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">
                How long does the quiz take?
              </h3>
              <p className="text-gray-700 mt-2">Usually less than 2 minutes.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
