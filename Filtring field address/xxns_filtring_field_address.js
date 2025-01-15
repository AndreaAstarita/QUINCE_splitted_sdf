/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/ui/serverWidget', 'N/search'], function(serverWidget, search) {
    function beforeLoad(context) {
        if (context.type !== context.UserEventType.CREATE) {
            return;
        }

        var form = context.form;

        // Aggiungi il campo di selezione
        var campoOrdiniVendita = form.addField({
            id: 'custpage_link_ordini_vendita',
            type: serverWidget.FieldType.SELECT,
            label: 'Ordini di vendita'
        });

        // Carica la ricerca salvata
        var ricercaSalvata = search.load({
            id: 'customsearch9202' // Sostituisci con l'ID della tua ricerca salvata
        });

        // Aggiungi un filtro per il vendor
        ricercaSalvata.filters.push(search.createFilter({
            name: 'internalid',
            operator: search.Operator.ANYOF,
            values: 2632//[vendorId]
        }));

        // Esegui la ricerca e ottieni i risultati
        var risultatiRicerca = ricercaSalvata.run().getRange({
            start: 0,
            end: 1000
        });

        // Popola il campo di selezione con i risultati della ricerca
        risultatiRicerca.forEach(function(risultato) {
            campoOrdiniVendita.addSelectOption({
                value: risultato.getValue('internalid'),
                text: risultato.getValue('address')
            });
        });
    }

    return {
        beforeLoad: beforeLoad
    };
});