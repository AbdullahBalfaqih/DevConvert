
import { ConversionWorkspace } from '@/components/conversion-workspace';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { AnimatedWord } from '@/components/animated-word';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Combine,
  Feather,
  Lock,
  Rabbit,
} from 'lucide-react';
import { SocialLinks } from '@/components/social-links';

export default function Home() {

  const features = [
    {
      icon: <Rabbit className="h-8 w-8 text-white" />,
      title: 'Blazing Fast',
      description: 'Instant client-side conversions with zero latency.',
    },
    {
      icon: <Combine className="h-8 w-8 text-white" />,
      title: 'Multi-Format',
      description: 'Supports JSON, CSV, TOML, YAML, and plain text.',
    },
    {
      icon: <Feather className="h-8 w-8 text-white" />,
      title: 'AI Beautify',
      description: 'Clean and format your code with a single click using AI.',
    },
    {
      icon: <Lock className="h-8 w-8 text-white" />,
      title: 'Secure & Private',
      description: 'All processing happens in your browser. Your data stays yours.',
    },
  ];
  
  const animatedWords = [
    'Instantly',
    'Immediately',
    'At once',
    'Right away',
    'Straightaway',
    'Promptly',
    'Forthwith',
    'Without delay',
    'Directly',
    'Quickly',
    'Rapidly',
    'Swiftly',
    'Speedily',
    'On the spot',
    'At the moment',
    'Instantaneously',
    'Right now',
    'In a flash',
    'In no time',
    'Pronto'
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-20 items-center justify-between px-4 md:px-6">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1">
        <section className="container mx-auto px-4 py-16 text-center md:px-6 md:py-24">
          <h1 className="font-headline text-5xl font-bold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
            <span className="block">Convert Data</span>
            <AnimatedWord words={animatedWords} />
          </h1>
          <p className="mx-auto mt-6 max-w-[700px] text-lg text-muted-foreground md:text-xl">
            A reliable, fast, and modern developer tool for seamless data
            format conversion and beautification.
          </p>
        </section>

        <section className="container mx-auto w-full max-w-5xl px-4 md:px-6">
           <ConversionWorkspace />
        </section>

        <section className="container mx-auto px-4 py-16 md:px-6 md:py-24">
           <h2 className="mb-12 text-center font-headline text-4xl font-bold">Why DevConvert?</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card
                key={feature.title}
                className="text-center transition-all duration-300 ease-out hover:shadow-xl hover:-translate-y-2 hover:border-foreground"
              >
                <CardHeader>
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-secondary">
                    {feature.icon}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <h3 className="text-2xl font-bold text-gray-200">{feature.title}</h3>
                  <p className="text-gray-400">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="mt-16 mb-8">
        <div className="container mx-auto flex flex-col items-center justify-center gap-4 px-4 md:px-6">
          <SocialLinks />
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Abdullah Balfaqih. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
