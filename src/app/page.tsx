import TicketForm from '@/components/TicketForm';
import MyTickets from '@/components/MyTickets';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Page header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            IT Helpdesk
          </h1>
          <p className="mt-1 text-base text-gray-500">Submit a support request</p>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Left column: Submit a Ticket */}
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              Submit a Ticket
            </h2>
            <TicketForm />
          </section>

          {/* Right column: My Tickets */}
          <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              My Tickets
            </h2>
            <MyTickets />
          </section>
        </div>
      </div>
    </div>
  );
}
