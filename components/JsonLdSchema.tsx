import React from 'react';

interface SoftwareSchemaProps {
  name: string;
  description: string;
  url: string;
  applicationSubCategory?: string;
}

export function ToolJsonLd({ name, description, url, applicationSubCategory = 'EducationalApplication' }: SoftwareSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url,
    applicationCategory: 'EducationalApplication',
    applicationSubCategory,
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    inLanguage: ['en-IN', 'mr-IN'],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}