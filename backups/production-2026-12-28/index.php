<?php
    session_start();
    if((!isset($_SESSION["loggedin"]) || (isset($_SESSION["loggedin"]) && $_SESSION["loggedin"] == false))){
        if(!isset($_GET['isGuest']) ||(isset($_GET['isGuest']) && $_GET['isGuest'] == "false")){
            header("Location:login.php");
            exit;
        }
       
    }
    if(isset($_GET['isGuest']) && $_GET['isGuest'] == "true"){
        session_destroy();
        $_SESSION = array();
    }
    require_once ('libs/functions.php');
    $obj = new Functions("usa");
    $query = $obj->myPdo->from('deliveryves_count')->select(array('combination,combination2, rack1Visible, vat, show_empty, racks'))->where('uid', $_SESSION["uid"]);
    $res= $query->fetch();
    
    if($res){
        $_SESSION["combination"]=$res['combination'];
        $_SESSION["combination2"]=$res['combination2'];
       $_SESSION["hideHint"]=$res['hideHint']==0?false:true;
       $_SESSION["showEmpty"]=$res['show_empty'];
       $_SESSION["racks"]=$res['racks'];
   
        // $_SESSION["address"]=$res['address'];
        $_SESSION["rack1Visible"]= $res['rack1Visible'];
        $_SESSION["vat"]= $res['vat'];
        $_SESSION["show_empty"]= $res['show_empty'];
    }

    $addressInfo= array();
    $addressQ = $obj->myPdo->from('deliveryves_address')->select(array())->where('uid', $_SESSION["uid"]);
    $addressR= $addressQ->fetchAll();
    foreach ($addressR as $resA) {
        // echo json_encode($resA);
        $addressInfo[$resA['addressID']]= array();
        $addressInfo[$resA['addressID']]['title'] = $resA['title'];
        $addressInfo[$resA['addressID']]['street'] = $resA['street'];
        $addressInfo[$resA['addressID']]['housenumber'] = $resA['housenumber'];
        $addressInfo[$resA['addressID']]['postalcode'] = $resA['postalcode'];
        $addressInfo[$resA['addressID']]['city'] = $resA['city'];
        $addressInfo[$resA['addressID']]['racks'] = $resA['racks'];
    }
    $_SESSION['address']= json_encode($addressInfo);

?>
<!doctype html>
<html lang="en">

<head>
    <meta charset="UTF-8" content="width=device-width,minimum-scale=1,maximum-scale=1" name="viewport">
    <link rel="icon"
        href="https://deliveryves.be/wp-content/uploads/2022/03/cropped-cropped-deliveryves-site-icon-1-192x192-1-32x32.png"
        sizes="32x32" />
    <link rel="icon"
        href="https://deliveryves.be/wp-content/uploads/2022/03/cropped-cropped-deliveryves-site-icon-1-192x192-1-192x192.png"
        sizes="192x192" />
    <style>
        @font-face {
            font-family: 'greycliff-medium';
            src: url('./fonts/greycliff-medium.ttf');
        }

        @font-face {
            font-family: 'greycliff-bold';
            src: url('./fonts/greycliff-bold.ttf');
        }


        body {
            overflow-x: hidden;
        }

        .dummy {
            color: #ffffff;
            position: absolute;
            top: 0;
            opacity: 0;
            z-index: -1;
        }
  .gameError {
        transform: translate(-50%, calc(100% + 20px));
      }
        .dummy p {
            opacity: 0;
        }

        .dummy p:nth-child(1) {
            font-family: 'greycliff-bold';
        }

        .dummy p:nth-child(2) {
            font-family: 'greycliff-medium';
        }

        #rotate.active {
            display: block;
        }

        #rotate {
            display: none;
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: #ffffff;
            z-index: 1000;
        }

        #rotate img {
            position: absolute;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
            width: 10%;
            max-width: 200px;
        }

        @media screen and (max-width: 768px) {

            #rotate img {
                width: 30% !important;
            }
        }

        #search-container,
        #homeScr,
        #delete_confirm,
        #skip_confirm,
              #how_sec,
        #logout_confirm,
        .user_form,
        #ready_info,
        #crate_info,
        #toggle_info,
        #crate_info2,
        .search_bottles,
        #change_address_confirm,
        .address_sec,.sub_categories,#koffie_sec {
            display: none;
        }

        .mobile_menu {
            transform: translateX(-400%);
        }
    </style>
 <script>
        window.showEmpty = '<?php echo $_SESSION["showEmpty"]; ?>';
        window.racks = '<?php echo $_SESSION["racks"]; ?>';
            
        window.hideHint = '<?php echo $_SESSION["hideHint"]; ?>';
        window.isGuest = '<?php echo $_GET["isGuest"]; ?>';
        window.isLoggedIn = '<?php echo $_SESSION["loggedin"]; ?>';
        window.username = '<?php echo $_SESSION["username"]; ?>';
        window.email = '<?php echo $_SESSION["email"]; ?>';
        window.mobile = '<?php echo $_SESSION["mobile"]; ?>';
        window.rack1Visible = '<?php echo $_SESSION["rack1Visible"]; ?>';
        window.userConfig = '<?php echo $_SESSION["combination"]; ?>';
         window.userConfig2 = '<?php echo $_SESSION["combination2"]; ?>';
        window.address = '<?php echo $_SESSION["address"]; ?>';
        window.vat = '<?php echo $_SESSION["vat"]; ?>';
        window.comments = '<?php echo json_encode($_SESSION["comments"] ?? ""); ?>';
        
        window.rack1Visible = parseInt(window.rack1Visible);
      
        if (!window.isLoggedIn) {
            window.rack1Visible = 1;
            window.userConfig = '[]';
            window.userConfig2 = '[]';
            window.address = '';
            window.vat = '';
            window.comments = '';
            window.racks='2';
        } else {
            window.address = JSON.parse(window.address)

        }
         
    </script>
</head>

<body>
   <div class="dummy">
      <p>Hello</p>
      <p>Hello</p>
      <p>Hello</p>
      <p>Hello</p>
      <p>HELLo</p>
    </div>
    <div class="mobile_menu active2">
      <div class="mobile_menu_close close"></div>
      <div class="content">
        <div class="logo"><img src="./assets/logo.png" alt="" srcset="" /></div>
        <div class="buttons">
          <div id="skipBtn">
            <img src="./assets/skip.png" alt="" srcset="" />
          </div>
          <div id="changeAddress">
            <img src="./assets/changeAddr.png" alt="" srcset="" />
          </div>
          <div class="mobile_skip_ui">
            <div class="bg">
              <img src="./assets/mobile_ui.png" alt="" srcset="" />
            </div>
            <div class="container">
              <div class="title">
                Zorg ervoor dat u uw kratplaatsingen opslaat zodra u klaar bent.
              </div>
              <div class="footer">
                <div class="left">
                  <div class="mobile_skip_check">
                    <img src="./assets/hintCheck.png" alt="" srcset="" />
                    <img
                      src="./assets/hintCheck1.png"
                      alt=""
                      srcset=""
                      class=""
                    />
                  </div>
                  <div class="label">Toon dit nooit meer</div>
                </div>
                <div class="right">
                  <div id="hideBtn">
                    <img src="./assets/hintClose.png" alt="" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="logoutBtn"><img src="./assets/logout.png" alt="" /></div>
      </div>
    </div>
    <div class="form_bg"></div>
    <div id="game-sec"></div>
    <div class="search_bottles">
      <div class="bottle" id="bottle_water">
        <img src="./assets/water.png" alt="" srcset="" />
      </div>
      <div class="bottle" id="bottle_koffie">
        <img src="./assets/koffie.png" alt="" srcset="" />
      </div>
      <div class="bottle" id="bottle_frisdrank">
        <img src="./assets/frisdrank.png" alt="" srcset="" />
      </div>
      <div class="bottle" id="bottle_fruitsap">
        <img src="./assets/fruitsap.png" alt="" srcset="" />
      </div>
      <div class="bottle" id="bottle_bieren">
        <img src="./assets/bier.png" alt="" srcset="" />
      </div>
      <div class="bottle" id="bottle_zuivel">
        <img src="./assets/zuivel.png" alt="" srcset="" />
      </div>
    </div>
    <div class="sub_categories">
      <div class="container">
        <div class="sub" data-parent-id="bottle_fruitsap" data-type="Appel">
          Appel
        </div>
        <div class="sub" data-parent-id="bottle_melk" data-type="Chocomelk">
          Chocomelk
        </div>
        <div class="sub" data-parent-id="bottle_melk" data-type="Melk">
          Melk
        </div>
        <div class="sub" data-parent-id="bottle_water" data-type="Bruisend">
          Bruisend
        </div>
        <div
          class="sub"
          data-parent-id="bottle_water"
          data-type="Niet bruisend"
        >
          Niet bruisend
        </div>
        <div
          class="sub"
          data-parent-id="bottle_fruitsap"
          data-type="Sinaasappel"
        >
          Sinaasappel
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Pils">
          Pils
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Blond">
          Blond
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Bruin">
          Bruin
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Witbier">
          Witbier
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Gueuze">
          Gueuze
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Triple">
          Triple
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Alcoholvrij">
          Alcoholvrij
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Streekbier">
          Streekbier
        </div>
        <div
          class="sub"
          data-parent-id="bottle_water"
          data-type="Licht bruisend"
        >
          Licht bruisend
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Trappist">
          Trappist
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Andere">
          Andere
        </div>
        <div class="sub" data-parent-id="bottle_frisdrank" data-type="Cola">
          Cola
        </div>
        <div class="sub" data-parent-id="bottle_frisdrank" data-type="Limonade">
          Limonade
        </div>
        <div class="sub" data-parent-id="bottle_frisdrank" data-type="Iced Tea">
          Iced Tea
        </div>
        <div
          class="sub"
          data-parent-id="bottle_frisdrank"
          data-type="Suikervrij"
        >
          Suikervrij
        </div>
        <div
          class="sub"
          data-parent-id="bottle_frisdrank"
          data-type="Sport en energie"
        >
          Sport en energie
        </div>
        <div
          class="sub"
          data-parent-id="bottle_frisdrank"
          data-type="Tonic en mixers"
        >
          Tonic en mixers
        </div>
        <div
          class="sub"
          data-parent-id="bottle_frisdrank"
          data-type="Sinaasappel"
        >
          Sinaasappel
        </div>
        <div
          class="sub"
          data-parent-id="bottle_frisdrank"
          data-type="Multifruit"
        >
          Multifruit
        </div>
        <div class="sub" data-parent-id="bottle_frisdrank" data-type="Andere">
          Andere
        </div>
        <div class="sub" data-parent-id="bottle_wijn" data-type="Andere">
          Andere
        </div>
        <div class="sub" data-parent-id="bottle_wijn" data-type="Alcoholvrij">
          Alcoholvrij
        </div>
        <div class="sub" data-parent-id="bottle_zuivel" data-type="Melk">
          Melk
        </div>
        <div class="sub" data-parent-id="bottle_zuivel" data-type="Chocomelk">
          Chocomelk
        </div>
        <div
          class="sub"
          data-parent-id="bottle_zuivel"
          data-type="Kids en baby's"
        >
          Kids en baby's
        </div>
        <div class="sub" data-parent-id="bottle_zuivel" data-type="Lactosevrij">
          Lactosevrij
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="Fruitbier">
          Fruitbier
        </div>
        <div
          class="sub"
          data-parent-id="bottle_fruitsap"
          data-type="Multifruit"
        >
          Multifruit
        </div>
        <div
          class="sub"
          data-parent-id="bottle_fruitsap"
          data-type="Appel/kers"
        >
          Appel/kers
        </div>
        <div
          class="sub"
          data-parent-id="bottle_fruitsap"
          data-type="Pompelmoes"
        >
          Pompelmoes
        </div>
        <div class="sub" data-parent-id="bottle_fruitsap" data-type="Tomaat">
          Tomaat
        </div>
        <div class="sub" data-parent-id="bottle_fruitsap" data-type="Peer">
          Peer
        </div>
        <div
          class="sub"
          data-parent-id="bottle_water"
          data-type="Water met smaakje"
        >
          Water met smaakje
        </div>
        <div class="sub" data-parent-id="bottle_frisdrank" data-type="Bruisend">
          Bruisend
        </div>
        <div class="sub" data-parent-id="bottle_bieren" data-type="IPA">
          IPA
        </div>
        <div class="sub" data-parent-id="bottle_fruitsap" data-type="Bio">
          Bio
        </div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
        <div class="sub" data-parent-id="bottle_" data-type=""></div>
      </div>
    </div>
    <div id="search-container">
      <div class="box-container">
        <input
          id="search-box"
          placeholder="Zoek je favoriete drank..."
          maxlength="25"
        />
        <div class="search-icon">
          <img src="./assets/search-icon.png" alt="" />
        </div>
      </div>
      <div id="suggestions-container"></div>
    </div>
    <div id="delete_confirm" class="">
      <div class="container">
        <div class="head">Ben je zeker dat je het 2de rek wil weghalen??</div>
        <div class="info">
          Een 2de rek resulteerd in minder delivery kosten.
        </div>
        <div class="buttons">
          <div class="btn" id="cancel">Annuleer</div>
          <div class="btn yellow" id="confirm">Bevestig</div>
        </div>
      </div>
    </div>
    <div id="change_address_confirm" class="">
      <div class="container">
        <div class="head">
          Ben je zeker dat je naar je ander adres wilt gaan?
        </div>
        <div class="info">
          Je wijzigingen op dit adres zijn nog niet opgeslagen.
        </div>
        <div class="buttons">
          <div class="btn" id="cancel">Annuleer</div>
          <div class="btn yellow" id="confirm">Bevestig</div>
        </div>
      </div>
    </div>
    <div id="skip_confirm" class="">
      <div class="container">
        <div class="head">
          Je kunt opslaan zodra je krattenrekken volledig gevuld zijn. Bijna
          daar, bedankt!
        </div>
        <div class="buttons"><div class="btn yellow" id="cancel">OK</div></div>
      </div>
    </div>
    <div id="how_sec" class="">
      <div class="close" id="howClose"></div>
      <div class="container">
        <button class="collapsible">
          <b>1- WAAROM WERKEN WE MET KRATTENREKKEN?</b>
        </button>
        <div class="content">
          <p>
            <br />Met onze krattenrekken heb je altijd voldoende drank in
            voorraad, zonder je stock te moeten controleren of telkens opnieuw
            te moeten bestellen.
          </p>
          <br />
          <p><b>Hoe werkt het?</b></p>
          <br />
          <ul>
            <li>
              We plaatsen in de gratis krattenrekken ongeveer
              <b>25% extra voorraad</b> voor de periode tot onze volgende
              levering.
            </li>
            <li>
              Die extra voorraad betaal je niet vooraf, maar pas na verbruik en
              enkel voor wat je werkelijk hebt verbruikt.
            </li>
            <li>
              Zo is de kans veel kleiner dat je zonder drank valt, ook wanneer
              je tijdelijk meer verbruikt dan gewoonlijk.
            </li>
            <li>
              De rekken zorgen voor een nette en overzichtelijke opslag, zonder
              gestapelde bakken.
            </li>
            <li>
              Dankzij de vaste opstelling kan onze chauffeur je verbruik snel en
              correct tellen.
            </li>
          </ul>
          <br />
          <p><b>Zo geniet je van:</b></p>
          <br />
          <ul>
            <li>Altijd voldoende drank in voorraad.</li>
            <li>Geen voorraadcontroles meer.</li>
            <li>Nooit meer opnieuw bestellen.</li>
            <li>Een nette en overzichtelijke opslag.</li>
            <li>Een voorraad die tijdig wordt aangevuld.</li>
            <li>
              Voorstellen om je voorraad verder te optimaliseren op basis van je
              verbruik.
            </li>
          </ul>
          <br />
        </div>
        <button class="collapsible">
          <b>2- HOE WERKT DEZE DRANKPLANNER?</b>
        </button>
        <div class="content">
          <br />
          <ul>
            <li>
              Je ziet <b>2 krattenrekken</b>. Dit is het ideale voorraadvolume
              voor de meeste gezinnen en kleine kantoren bij een leverfrequentie
              van ongeveer <b>3 tot 8 weken</b>.
            </li>
            <li>
              Heb je een groot kantoor of een hoger verbruik? Dan kunnen we tot
              <b>4 krattenrekken</b> plaatsen.
            </li>
          </ul>
          <br />
          <p><b>Zo stel je je voorraad samen</b></p>
          <br />
          <ul>
            <li>
              Kies een categorie, zoals <b>Frisdranken</b>, om het aanbod te
              bekijken.
            </li>
            <li>
              Of gebruik de <b>zoekfunctie</b> om meteen je favoriete drank te
              vinden (bv. Cola Zero).
            </li>
            <li>
              Vul beide krattenrekken volledig (<b>8 niveaus</b>) met de dranken
              van jouw keuze. Zo beschik je over voldoende voorraad tot onze
              volgende levering.
            </li>
            <li>
              Verdeel de <b>8 niveaus</b> volgens je verwachte verbruik. Geef de
              meeste ruimte aan de dranken die je het vaakst drinkt. Voorzie
              bijvoorbeeld <b>5 niveaus</b> voor plat en bruiswater en gebruik
              de <b>3 overige niveaus</b> voor dranken die je minder vaak
              verbruikt.
            </li>
            <li>
              Verbruik je van een bepaalde drank slechts af en toe? Dan volstaat
              meestal <b>1 krat</b>.
            </li>
            <li>
              Heb je van sommige dranken zelfs geen volledig krat nodig? Stel
              dan een <b>mixed krat</b> samen met
              <b>2 tot 4 verschillende dranken</b>.
            </li>
          </ul>
          <br />
          <p><b>Klaar?</b></p>
          <br />
          <ul>
            <li>Klik op <b>Bewaren</b>.</li>
            <li>
              Controleer je keuze. Klik indien nodig op <b>Annuleer</b> om terug
              te keren en wijzigingen aan te brengen.
            </li>
            <li>
              Is alles in orde? Klik dan op <b>Bevestigen</b> om je aanvraag te
              voltooien.
            </li>
            <li>Vul je gegevens in.</li>
            <li>
              Wij bepalen daarna de ideale leverfrequentie op basis van je
              verbruik (bv. om de <b>3, 4 of 8 weken</b>).
            </li>
          </ul>
          <br />
        </div>
        <button class="collapsible"><b>2- HEB JE NOG VRAGEN?</b></button>
        <div class="content">
          <br />
          <p>
            Contacteer ons via het contactformulier op onze website, onder de
            rubriek
            <a href="https://deliveryves.be/neem-contact-op/"><b>Contact</b></a
            >.
          </p>
          <br />
        </div>
      </div>
    </div>
    <div id="ready_info" class="">
      <div class="container">
        <div class="head">
          Proficiat, je krattenrekken zijn nu netjes opgevuld.
        </div>
        <div class="info">
          Zit je drankenvoorraad nu goed? Klik op BEVESTIG om verder te gaan.
          Wil je nog eens controleren of iets wijzigen klik op ANNULEER.
        </div>
        <div class="buttons">
          <div class="btn" id="cancel">Annuleer</div>
          <div class="btn yellow" id="confirm">Bevestig</div>
        </div>
      </div>
    </div>
    <div id="logout_confirm" class="">
      <div class="container">
        <div class="head">Ben je zeker dat je wilt uitloggen?</div>
        <div class="info">
          Je wijzigingen zullen niet worden niet opgeslagen.
        </div>
        <div class="buttons">
          <div class="btn" id="lg_confirm">Uitloggen</div>
          <div class="btn yellow" id="lg_cancel">Terug</div>
        </div>
      </div>
    </div>
    <div class="user_form">
      <div class="container">
        <div class="head">
          Je bent er bijna! Vergeet niet op VERSTUUR te drukken.
        </div>
        <div class="field">
          <input name="name" id="name" placeholder="Naam" />
        </div>
        <div class="field">
          <input type="email" name="email" id="email" placeholder="Email" />
        </div>
        <div class="field">
          <input type="tel" name="mobile" id="mobile" placeholder="GSM" />
        </div>
        <div class="field">
          <input name="address" id="address" placeholder="Adres" />
        </div>
        <div class="field"><input name="vat" id="vat" placeholder="BTW" /></div>
        <div class="field">
          <textarea
            type="text"
            name="comments"
            id="comments"
            placeholder="Noteer hier vragen of opmerkingen."
            rows="4"
          ></textarea>
        </div>
        <div class="buttons">
          <div class="back">Wijzig</div>
          <div class="user_submit">Verstuur</div>
        </div>
      </div>
    </div>
    <div id="crate_info" class="">
      <div class="container">
        <div class="head">
          Wanneer kies je voor een krat kleine flessen mixed?
        </div>
        <div class="info">
          Voor het samenstellen van het perfecte drankenassortiment heb je soms
          geen volle kratten van elke drank nodig. Drink je bepaalde dranken
          minder vaak, maar wil je ze toch graag in je assortiment? Dan is een
          mixed krat de ideale oplossing. Hiermee kun je een krat vullen per 6
          of 12 flesjes van verschillende dranken (meestal 24 flesjes in en
          krat). Beperk het aantal mixed kratten tot maximaal 2 per consignatie.
          Een mixed voor grote flessen is niet mogelijk.
        </div>
        <div class="buttons">
          <div class="btn yellow" id="cancel">Terug</div>
        </div>
      </div>
    </div>
    <div id="crate_info2" class="">
      <div class="container">
        <div class="head">Waarvoor dient de box?</div>
        <div class="info">
          <p>Je gebruikt deze box afhankelijk van je situatie:</p>
          <br />
          <p>
            Als leeggoedbox voor flesjes die uit de koelkast komen en niet meer
            in de kratten passen. Of als koffiebox wanneer je koffie in
            consignatie hebt — hierin wordt je koffie geleverd en bewaard.
          </p>
          <br />
          <p>Onze driver leegt of vult de box bij elke levering.</p>
        </div>
        <div class="buttons">
          <div class="btn yellow" id="cancel">Terug</div>
        </div>
      </div>
    </div>
    <div id="toggle_info" class="">
      <div class="container">
        <div class="head">Wat is een mixed krat?</div>
        <div class="info">
          Een mixed krat laat je toe om verschillende soorten dranken samen in
          één krat te combineren.
        </div>
      </div>
    </div>
    <div id="mixed_options" class="">
      <div class="container">
        <div class="option" id="option-12">MIXED KRAT GROTE FLESSEN (12)</div>
        <div class="option" id="option-24">MIXED KRAT KLEINE FLESSEN (24)</div>
        <div class="option" id="option-fixed">TERUG</div>
      </div>
    </div>
    <div class="gameError" role="alert" aria-live="assertive"></div>
    <div class="address_sec">
      <div class="content"></div>
      <div class="btn" id="confirm_address">BEVESTIG</div>
      <div class="address_error">Please choose an address</div>
    </div>
    <div class="final_loader">
      <div class="icon"><img src="./assets/loader.gif" alt="" srcset="" /></div>
    </div>
    <div id="rotate"><img src="./assets/rotate.png" alt="" srcset="" /></div>
    <div id="koffie_sec" class="">
      <div class="koffie_list">
        <div class="container">
          <div class="title">
            <div class="name">Koffie Item</div>
            <div class="quantity">Aantal</div>
            <div class="modifier"></div>
          </div>
          <div class="content"></div>
          <div class="btn yellow" id="koffie_cancel">Bevestigen</div>
          <div class="btn yellow" id="koffie_add">Add Koffie</div>
        </div>
      </div>
    </div>
    <script src="./index.js?v=7.1.4.35"></script>
</body>

</html>