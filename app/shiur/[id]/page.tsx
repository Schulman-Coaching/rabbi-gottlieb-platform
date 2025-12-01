import dynamic from 'next/dynamic';

const ShiurClient = dynamic(() => import('./ShiurClient'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-torah-cream">
      <div className="text-center">
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-torah-gold/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-torah-gold border-t-transparent animate-spin"></div>
        </div>
        <p className="text-torah-navy font-medium">Loading shiur...</p>
      </div>
    </div>
  ),
});

export default function ShiurPage({ params }: { params: { id: string } }) {
  return <ShiurClient shiurId={params.id} />;
}
