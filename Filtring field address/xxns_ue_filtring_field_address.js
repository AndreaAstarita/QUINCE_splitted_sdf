/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/ui/serverWidget', 'N/search'], function(serverWidget, search) {
    function beforeLoad(context) {
        var form = context.form;

        // Aggiungi il campo di selezione sotto la subtab "address"
        var campocustom = form.addField({
            id: 'custpage_indirizzo_spedizione',
            type: serverWidget.FieldType.SELECT,
            label: 'Indirizzo Spedizione',
            container: 'address' // Specifica la subtab "address"
        });

        campocustom.defaultValue = null;

        // Ottieni il valore del campo custbodyxxns_vendorsship
        var vendorId = context.newRecord.getValue('custbodyxxns_vendorsship');

        if (vendorId) {
            // Carica la ricerca salvata
            var ricercaSalvata = search.load({
                id: 'customsearch1502'
            });

            // Aggiungi un filtro per il vendor
            ricercaSalvata.filters.push(search.createFilter({
                name: 'internalid',
                operator: search.Operator.ANYOF,
                values: vendorId
            }));

            // Esegui la ricerca e ottieni i risultati
            var risultatiRicerca = ricercaSalvata.run().getRange({
                start: 0,
                end: 1000
            });

            // Popola il campo di selezione con i risultati della ricerca
            risultatiRicerca.forEach(function(risultato) {
                campocustom.addSelectOption({
                    value: risultato.getValue('internalid'),
                    text: risultato.getValue('addresslabel')
                });
            });
        }
    }

    return {
        beforeLoad: beforeLoad
    };
});