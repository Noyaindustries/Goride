"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandName } from "@/components/brand/BrandName";
import type { ModalType, ReservePayload } from "./fleet-data";
import { BookingWizard } from "@/components/bookings/BookingWizard";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";

type HomeModalProps = {
  open: boolean;
  type: ModalType | null;
  reserve: ReservePayload;
  onClose: () => void;
  onOpen: (type: ModalType, reserve?: ReservePayload) => void;
};

type ContactForm = {
  name: string;
  company: string;
  email: string;
  fleetSize: string;
};

const MODAL_LABELS: Record<ModalType, string> = {
  login: "Espace client",
  register: "Inscription",
  reserve: "Réservation",
  contact: "Entreprises",
  howitworks: "Processus",
};

export function HomeModal({ open, type, reserve, onClose, onOpen }: HomeModalProps) {
  const {
    carName,
    vehicleId,
    startDate: initialStart,
    endDate: initialEnd,
    agencyCity,
  } = reserve;

  const [contact, setContact] = useState<ContactForm>({
    name: "",
    company: "",
    email: "",
    fleetSize: "1–10 véhicules",
  });
  const [contactHoneypot, setContactHoneypot] = useState("");
  const [contactMessage, setContactMessage] = useState<string | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  async function handleContactSubmit() {
    setContactLoading(true);
    setContactMessage(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contact.name,
          company: contact.company,
          email: contact.email,
          fleetSize: contact.fleetSize,
          type: "enterprise",
          website: contactHoneypot,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Envoi impossible");
      const msg = data.message ?? "Demande envoyée.";
      toastOnSuccess(msg);
      setContactMessage(msg);
      setContact({ name: "", company: "", email: "", fleetSize: "1–10 véhicules" });
      setContactHoneypot("");
    } catch (error) {
      setContactMessage(toastOnError(error));
    } finally {
      setContactLoading(false);
    }
  }

  if (!open || !type) return null;

  return (
    <div
      className={`modal-overlay ${open ? "open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div className={`modal ${type === "reserve" ? "modal--wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer">
          <i className="fas fa-times" />
        </button>

        <p className="modal-eyebrow">{MODAL_LABELS[type]}</p>

        {type === "login" && (
          <>
            <h2 id="modal-title" className="modal-title">Connexion à votre compte</h2>
            <p className="modal-sub">
              Accédez à vos réservations, factures et informations de prise en charge.
            </p>
            <div className="modal-form">
              <div className="modal-trust">
                <span><i className="fas fa-lock" /> Connexion sécurisée</span>
                <span><i className="fas fa-shield-alt" /> Données protégées</span>
              </div>
              <Link href="/sign-in" className="btn-modal-primary inline-block text-center">
                Se connecter
              </Link>
              <p className="modal-switch">
                Pas encore de compte ?{" "}
                <button type="button" className="modal-link" onClick={() => onOpen("register")}>
                  Créer un compte
                </button>
              </p>
            </div>
          </>
        )}

        {type === "register" && (
          <>
            <h2 id="modal-title" className="modal-title">
              Créer un compte <BrandName />
            </h2>
            <p className="modal-sub">
              Inscription gratuite pour réserver en ligne et suivre vos locations.
            </p>
            <div className="modal-form">
              <ul className="modal-benefits">
                <li><i className="fas fa-check" /> Réservation et paiement en ligne</li>
                <li><i className="fas fa-check" /> Historique et confirmations</li>
                <li><i className="fas fa-check" /> Assistance client dédiée</li>
              </ul>
              <Link href="/sign-up" className="btn-modal-primary inline-block text-center">
                Créer mon compte
              </Link>
              <p className="modal-switch">
                Déjà inscrit ?{" "}
                <button type="button" className="modal-link" onClick={() => onOpen("login")}>
                  Se connecter
                </button>
              </p>
            </div>
          </>
        )}

        {type === "reserve" && vehicleId ? (
          <>
            <h2 id="modal-title" className="modal-title">Réservation premium</h2>
            <p className="modal-sub">
              Parcours guidé en 4 étapes — devis instantané et paiement sécurisé.
            </p>
            <BookingWizard
              vehicleId={vehicleId}
              vehicleName={carName}
              initialStartDate={initialStart}
              initialEndDate={initialEnd}
              initialPickupCity={agencyCity}
              layout="modal"
            />
          </>
        ) : null}
        {type === "contact" && (
          <>
            <h2 id="modal-title" className="modal-title">Demande entreprise</h2>
            <p className="modal-sub">
              Décrivez votre besoin : un conseiller vous recontacte sous 24 heures ouvrées.
            </p>
            <div className="modal-form">
              <div
                className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
                aria-hidden="true"
              >
                <label htmlFor="contact-website">Site web</label>
                <input
                  id="contact-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={contactHoneypot}
                  onChange={(e) => setContactHoneypot(e.target.value)}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="contact-name">Nom complet</label>
                  <input
                    id="contact-name"
                    type="text"
                    placeholder="Jean Dupont"
                    value={contact.name}
                    onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="contact-company">Société</label>
                  <input
                    id="contact-company"
                    type="text"
                    placeholder="Raison sociale"
                    value={contact.company}
                    onChange={(e) => setContact((c) => ({ ...c, company: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="contact-email">Email professionnel</label>
                <input
                  id="contact-email"
                  type="email"
                  placeholder="vous@entreprise.com"
                  value={contact.email}
                  onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="contact-fleet">Volume estimé</label>
                <select
                  id="contact-fleet"
                  value={contact.fleetSize}
                  onChange={(e) => setContact((c) => ({ ...c, fleetSize: e.target.value }))}
                >
                  <option>1–10 véhicules</option>
                  <option>11–50 véhicules</option>
                  <option>51–200 véhicules</option>
                  <option>200+ véhicules</option>
                </select>
              </div>
              <button
                type="button"
                className="btn-modal-primary"
                disabled={contactLoading}
                onClick={() => void handleContactSubmit()}
              >
                {contactLoading ? "Envoi en cours…" : "Envoyer la demande"}
              </button>
              {contactMessage ? (
                <p className={contactMessage.includes("Erreur") ? "modal-error" : "modal-success"}>
                  {contactMessage}
                </p>
              ) : null}
            </div>
          </>
        )}

        {type === "howitworks" && (
          <>
            <h2 id="modal-title" className="modal-title">Parcours de location</h2>
            <p className="modal-sub">Quatre étapes structurées, de la recherche à la remise du véhicule.</p>
            <div className="modal-form">
              <ol className="modal-steps-list">
                <li>Recherche par ville, dates et catégorie</li>
                <li>Validation des conditions</li>
                <li>Confirmation contractuelle en ligne</li>
                <li>Prise en charge en agence partenaire</li>
              </ol>
              <button
                type="button"
                className="btn-modal-secondary"
                onClick={() => {
                  onClose();
                  document.getElementById("how")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Voir le détail des étapes
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
