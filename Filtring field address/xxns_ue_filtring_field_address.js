/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/ui/serverWidget', 'N/search', 'N/record'], function (serverWidget, search, record) {
    function beforeLoad(context) {
        var form = context.form;

        var campocustom = form.addField({
            id: 'custpage_indirizzo_spedizione',
            type: serverWidget.FieldType.SELECT,
            label: 'Indirizzo Spedizione',
            container: 'address' // Specifica la subtab "address"
        });

        var vendorId = context.newRecord.getValue('custbodyxxns_vendorsship');

        if (vendorId) {
            // Carica la ricerca salvata
            var ricercaSalvata = search.load({
                id: 'customsearch1502'
            });

            ricercaSalvata.filters.push(search.createFilter({
                name: 'internalid',
                operator: search.Operator.ANYOF,
                values: vendorId
            }));

            var risultatiRicerca = ricercaSalvata.run().getRange({
                start: 0,
                end: 1000
            });

            var indirizziAggiunti = {};

            risultatiRicerca.forEach(function (risultato) {
                var indirizzoId = risultato.getValue({ name: "internalid", join: "Address" });
                var addressLabel = risultato.getValue('addresslabel');
                log.debug("addressLabel", addressLabel);
                campocustom.addSelectOption({
                    value: indirizzoId,
                    text: addressLabel
                });
            });
        }
    }

    function afterSubmit(context) {
        var newRecord = context.newRecord;
        var indirizzoSpedizione = newRecord.getValue('custpage_indirizzo_spedizione');
        log.debug("indirizzoSpedizione", indirizzoSpedizione);

        if (indirizzoSpedizione) {
            // Carica la ricerca salvata
            var ricercaSalvata = search.load({
                id: 'customsearch1502'
            });

            ricercaSalvata.filters.push(search.createFilter({
                name: 'internalid',
                join: 'Address',
                operator: search.Operator.ANYOF,
                values: indirizzoSpedizione
            }));

            var risultatiRicerca = ricercaSalvata.run().getRange({
                start: 0,
                end: 1
            });

            if (risultatiRicerca.length > 0) {
                var addressLabel = risultatiRicerca[0].getValue('addresslabel');
                log.debug("addressLabel", addressLabel);

                record.submitFields({
                    type: newRecord.type,
                    id: newRecord.id,
                    values: {
                        custbody8: addressLabel //
                    }
                });
            }
        }
    }

    return {
        beforeLoad: beforeLoad,
        afterSubmit: afterSubmit
    };
});