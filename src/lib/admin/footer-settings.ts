import type { FooterConfigFields } from "@/lib/admin/platform-config";
import type { PublicFooter } from "@/lib/public/footer";

export type FooterEditableConfig = {
  tagline: string;
  address: string;
  phone: string;
  email: string;
  copyrightSuffix: string;
  socialInstagram: string | null;
  socialFacebook: string | null;
  socialLinkedin: string | null;
  socialYoutube: string | null;
};

export function footerEditableFromConfig(cfg: FooterConfigFields): FooterEditableConfig {
  return {
    tagline: cfg.footerTagline,
    address: cfg.footerAddress,
    phone: cfg.footerPhone,
    email: cfg.footerEmail,
    copyrightSuffix: cfg.footerCopyrightSuffix,
    socialInstagram: cfg.footerSocialInstagram,
    socialFacebook: cfg.footerSocialFacebook,
    socialLinkedin: cfg.footerSocialLinkedin,
    socialYoutube: cfg.footerSocialYoutube,
  };
}

export function footerEditableToPatch(footer: FooterEditableConfig): FooterConfigFields {
  return {
    footerTagline: footer.tagline.trim(),
    footerAddress: footer.address.trim(),
    footerPhone: footer.phone.trim(),
    footerEmail: footer.email.trim(),
    footerCopyrightSuffix: footer.copyrightSuffix.trim(),
    footerSocialInstagram: footer.socialInstagram?.trim() || null,
    footerSocialFacebook: footer.socialFacebook?.trim() || null,
    footerSocialLinkedin: footer.socialLinkedin?.trim() || null,
    footerSocialYoutube: footer.socialYoutube?.trim() || null,
  };
}

export function publicFooterFromEditable(footer: FooterEditableConfig): PublicFooter {
  return {
    tagline: footer.tagline,
    address: footer.address,
    phone: footer.phone,
    email: footer.email,
    copyrightSuffix: footer.copyrightSuffix,
    social: {
      instagram: footer.socialInstagram,
      facebook: footer.socialFacebook,
      linkedin: footer.socialLinkedin,
      youtube: footer.socialYoutube,
    },
  };
}
